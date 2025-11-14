# app/init_db.py
from app.db import Base, engine
from app.models.user import User
from app.models.chat import Chat

def init():
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    init()
