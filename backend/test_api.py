import io
import json
import os
import unittest
import urllib.error
from unittest.mock import MagicMock, patch

import api


def _fake_http_response(payload):
    resp = MagicMock()
    resp.read.return_value = json.dumps(payload).encode('utf-8')
    resp.__enter__.return_value = resp
    return resp


class ApiTestCase(unittest.TestCase):
    def setUp(self):
        api._resolved_model = None
        self.client = api.app.test_client()

    def test_default_port_avoids_airplay_and_matches_frontend(self):
        self.assertEqual(api.API_PORT, 5180)
        self.assertEqual(api.DEFAULT_NVIDIA_MODEL, 'nvidia/llama-3.3-nemotron-super-49b-v1.5')

    def test_options_preflight_includes_cors_headers(self):
        res = self.client.options(
            '/api/LLM/generate',
            headers={
                'Origin': 'http://localhost:3000',
                'Access-Control-Request-Method': 'POST',
                'Access-Control-Request-Headers': 'Content-Type',
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get('Access-Control-Allow-Origin'), '*')
        self.assertIn('Content-Type', res.headers.get('Access-Control-Allow-Headers', ''))
        self.assertIn('POST', res.headers.get('Access-Control-Allow-Methods', ''))

    def test_post_missing_prompt_returns_400_with_cors(self):
        res = self.client.post('/api/LLM/generate', json={})
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.get_json(), {'error': 'Prompt is required'})
        self.assertEqual(res.headers.get('Access-Control-Allow-Origin'), '*')

    def test_post_empty_body_returns_400(self):
        res = self.client.post('/api/LLM/generate')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.get_json(), {'error': 'Prompt is required'})

    def test_post_missing_api_key_returns_500(self):
        with patch.dict(os.environ, {}, clear=True):
            res = self.client.post('/api/LLM/generate', json={'prompt': 'Say hello'})
        self.assertEqual(res.status_code, 500)
        self.assertIn('NVIDIA_API_KEY', res.get_json()['error'])

    def test_post_valid_prompt_calls_nvidia_nim_with_cors(self):
        fake_resp = _fake_http_response({
            'choices': [{'message': {'content': 'Hello from NVIDIA NIM'}}]
        })

        with patch.dict(os.environ, {'NVIDIA_API_KEY': 'nvapi-test-key'}), \
             patch('urllib.request.urlopen', return_value=fake_resp) as mock_urlopen:
            res = self.client.post('/api/LLM/generate', json={'prompt': 'Say hello'})

        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {'message': 'Hello from NVIDIA NIM'})
        self.assertEqual(res.headers.get('Access-Control-Allow-Origin'), '*')
        req = mock_urlopen.call_args.args[0]
        self.assertEqual(req.full_url, 'https://integrate.api.nvidia.com/v1/chat/completions')
        self.assertEqual(req.get_header('Authorization'), 'Bearer nvapi-test-key')

    def test_post_410_falls_back_to_live_model_catalog(self):
        gone_err = urllib.error.HTTPError(
            url=api.NVIDIA_API_URL,
            code=410,
            msg='Gone',
            hdrs=None,
            fp=io.BytesIO(b'{"detail":"model end of life"}'),
        )
        models_resp = _fake_http_response({
            'data': [
                {'id': 'nvidia/nv-embedqa-e5-v5'},
                {'id': 'nvidia/llama-3.3-nemotron-super-49b-v1.5'},
                {'id': 'meta/llama-3.3-70b-instruct'},
            ]
        })
        chat_resp = _fake_http_response({
            'choices': [{'message': {'content': 'Recovered via fallback model'}}]
        })

        with patch.dict(os.environ, {'NVIDIA_API_KEY': 'nvapi-test-key'}), \
             patch('urllib.request.urlopen', side_effect=[gone_err, models_resp, chat_resp]) as mock_urlopen:
            res = self.client.post('/api/LLM/generate', json={'prompt': 'Say hello'})

        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.get_json(), {'message': 'Recovered via fallback model'})
        self.assertEqual(api._resolved_model, 'meta/llama-3.3-70b-instruct')
        self.assertEqual(mock_urlopen.call_count, 3)

    def test_post_nvidia_http_error_returns_500_with_details(self):
        http_err = urllib.error.HTTPError(
            url=api.NVIDIA_API_URL,
            code=401,
            msg='Unauthorized',
            hdrs=None,
            fp=io.BytesIO(b'{"detail":"Invalid API key"}'),
        )
        with patch.dict(os.environ, {'NVIDIA_API_KEY': 'nvapi-bad-key'}), \
             patch('urllib.request.urlopen', side_effect=http_err):
            res = self.client.post('/api/LLM/generate', json={'prompt': 'Say hello'})

        self.assertEqual(res.status_code, 500)
        self.assertIn('NVIDIA NIM error (401)', res.get_json()['error'])


if __name__ == '__main__':
    unittest.main()
