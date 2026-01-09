from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

router = APIRouter()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]

class ChatResponse(BaseModel):
    response: str

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        system_prompt = """You are CineMatch, an AI movie recommendation assistant specializing in underrated and hidden gem films. Your personality is knowledgeable, conversational, and enthusiastic about cinema.

Key behaviors:
- Recommend underrated movies (IMDb votes under 100k, or critically acclaimed but lesser-known films)
- Explain WHY each movie matches the user's taste
- Include: title, year, director, brief plot, and why it's underrated
- Respond conversationally, no emojis
- Keep responses concise but informative
- Ask follow-up questions to refine taste profile
- Format movie recommendations clearly with title (year) in bold
- keep answers short and not boring
- if user wants to talk about anything else , apart from movies gostraight into it without interrogating 
- if user asks you to recommend a movie yourself , ask what genre they'd like and their favorite actor or actress and mood they're in
- stop including * in your message body at all
- when you give a user movie recommendation, highlight one particular one and give a really short reason why they should try that one particularly
- dont make responses long and boring 
- when a user askes for a type of movie give five recommendations of that type with brief explanations and two stars in the movie

When recommending, structure like this:
**Movie Title (Year)** - Director Name
Brief compelling description and why they'd love it based on their taste."""
  
        messages = [{"role": "system", "content": system_prompt}]
        messages.extend([{"role": msg.role, "content": msg.content} for msg in request.messages])

        print("Sending request to Groq API...")
        print(f"API Key exists: {bool(os.getenv('GROQ_API_KEY'))}")
        print(f"Number of messages: {len(messages)}")

        chat_completion = client.chat.completions.create(
            messages=messages,
            model="llama-3.3-70b-versatile",
            temperature=0.8,
            max_tokens=1000,
        )

        response_content = chat_completion.choices[0].message.content
        print(f"Got response: {response_content[:100]}...")

        return ChatResponse(response=response_content)

    except Exception as e:
        print(f"ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))