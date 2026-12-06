from flask import Flask, request, jsonify
from anthropic import Anthropic
import os

app = Flask(__name__)

# Initialize Anthropic client (API Key should be in environment variables for production/demo)
API_KEY = os.environ.get("ANTHROPIC_API_KEY")
llm_client = Anthropic(api_key=API_KEY)

@app.route('/api/LLM/generate', methods=['POST'])
def generate_response():
    data = request.get_json()
    prompt = data.get('prompt')

    if not prompt:
        return jsonify({"error": "Prompt is required"}), 400

    try:
        # Use the Anthropic client to generate a response
        response = llm_client.messages.create(
            model="claude-3-sonnet-20240229", # Using a standard model
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}]
        )
        # Extracting a simple text response from the complex Anthropic response object
        llm_message = response.content[0].text if response.content else "No response content found."

        return jsonify({"message": llm_message}), 200
    except Exception as e:
        print(f"Error calling Anthropic API: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Note: In a real deployment, use a proper WSGI server like Gunicorn
    app.run(debug=True, port=5000)