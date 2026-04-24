from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError

from database import get_session
from models.db_models import User, Company
from utils.auth_utils import verify_password, get_password_hash, create_access_token, SECRET_KEY, ALGORITHM

router = APIRouter(prefix="/api/auth", tags=["Auth"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    company_name: str
    total_employees: int = 0
    male_count: int = 0
    female_count: int = 0
    established_year: int = 2024

class LoginRequest(BaseModel):
    email: str
    password: str

async def get_current_user(token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    async with get_session() as session:
        result = await session.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user is None:
            raise credentials_exception
        return user


@router.post("/register")
async def register(body: RegisterRequest):
    async with get_session() as session:
        # Check if user exists
        result = await session.execute(select(User).where(User.email == body.email))
        if result.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already registered")
            
        # Create Company
        company = Company(
            name=body.company_name,
            total_employees=body.total_employees,
            male_count=body.male_count,
            female_count=body.female_count,
            established_year=body.established_year
        )
        session.add(company)
        await session.flush() # flush to get company id
        
        # Create User
        user = User(
            email=body.email,
            password_hash=get_password_hash(body.password),
            name=body.name,
            company_id=company.id,
            role="hr_admin"
        )
        session.add(user)
        await session.commit()
        
        # Auto login
        access_token = create_access_token(data={"sub": user.id})
        return {"access_token": access_token, "token_type": "bearer", "user_id": user.id, "company_id": company.id, "name": user.name}


@router.post("/login")
async def login(body: LoginRequest):
    async with get_session() as session:
        result = await session.execute(select(User).where(User.email == body.email))
        user = result.scalar_one_or_none()
        
        if not user or not verify_password(body.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password"
            )
            
        access_token = create_access_token(data={"sub": user.id})
        return {"access_token": access_token, "token_type": "bearer", "user_id": user.id, "company_id": user.company_id, "name": user.name}


@router.get("/me")
async def read_users_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role,
        "company_id": current_user.company_id
    }
