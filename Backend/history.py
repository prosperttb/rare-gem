from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from sqlalchemy.orm import Session
from database import get_db
from models import Conversation
import json

router = APIRouter()

class ConversationResponse(BaseModel):
    id: int
    title: str
    created_at: str
    updated_at: str

class ConversationDetail(BaseModel):
    id: int
    title: str
    messages: List[dict]
    created_at: str
    updated_at: str

@router.get("/history/{user_id}", response_model=List[ConversationResponse])
async def get_history(user_id: str, db: Session = Depends(get_db)):
    try:
        conversations = db.query(Conversation).filter(
            Conversation.user_id == user_id
        ).order_by(Conversation.updated_at.desc()).all()
        
        return [
            {
                "id": conv.id,
                "title": conv.title,
                "created_at": conv.created_at.isoformat(),
                "updated_at": conv.updated_at.isoformat()
            }
            for conv in conversations
        ]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history/{user_id}/{conversation_id}", response_model=ConversationDetail)
async def get_conversation(user_id: str, conversation_id: int, db: Session = Depends(get_db)):
    try:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id
        ).first()
        
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
        
        return {
            "id": conversation.id,
            "title": conversation.title,
            "messages": json.loads(conversation.messages),
            "created_at": conversation.created_at.isoformat(),
            "updated_at": conversation.updated_at.isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class SaveConversationRequest(BaseModel):
    user_id: str
    title: str
    messages: List[dict]

@router.post("/history/save")
async def save_conversation(request: SaveConversationRequest, db: Session = Depends(get_db)):
    try:
        conversation = Conversation(
            user_id=request.user_id,
            title=request.title,
            messages=json.dumps(request.messages)
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        
        return {"id": conversation.id, "message": "Conversation saved"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/history/{user_id}/{conversation_id}")
async def delete_conversation(user_id: str, conversation_id: int, db: Session = Depends(get_db)):
    try:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id
        ).first()
        
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
        
        db.delete(conversation)
        db.commit()
        
        return {"message": "Conversation deleted"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))