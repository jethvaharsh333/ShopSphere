import requests

# We use the CLIP model because it understands both Images and Text
API_URL = "https://api-inference.huggingface.co"
# You'll get this free key from Hugging Face console later
headers = {"Authorization": "Bearer YOUR_FREE_HF_TOKEN"}

def get_embedding(text):
    response = requests.post(API_URL, headers=headers, json={"inputs": text})
    return response.json()
