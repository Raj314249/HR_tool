from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from database import get_session
from models.db_models import User, Company, Department
from routers.auth import get_current_user

router = APIRouter(prefix="/api/company", tags=["Company"])

class DepartmentCreate(BaseModel):
    name: str
    current_headcount: int = 0

class DepartmentUpdate(BaseModel):
    name: str | None = None
    current_headcount: int | None = None

class CompanyUpdate(BaseModel):
    name: str | None = None
    total_employees: int | None = None
    male_count: int | None = None
    female_count: int | None = None
    established_year: int | None = None


@router.put("/profile")
async def update_company_profile(body: CompanyUpdate, current_user: User = Depends(get_current_user)):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="Not associated with a company")
    async with get_session() as session:
        result = await session.execute(select(Company).where(Company.id == current_user.company_id))
        company = result.scalar_one_or_none()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")
        
        if body.name is not None: company.name = body.name
        if body.total_employees is not None: company.total_employees = body.total_employees
        if body.male_count is not None: company.male_count = body.male_count
        if body.female_count is not None: company.female_count = body.female_count
        if body.established_year is not None: company.established_year = body.established_year
        
        await session.commit()
        return {"status": "success"}


@router.post("/departments")
async def create_department(body: DepartmentCreate, current_user: User = Depends(get_current_user)):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="Not associated with a company")
    async with get_session() as session:
        dept = Department(
            company_id=current_user.company_id,
            name=body.name,
            current_headcount=body.current_headcount
        )
        session.add(dept)
        await session.commit()
        return {"id": dept.id, "name": dept.name, "current_headcount": dept.current_headcount}


@router.put("/departments/{dept_id}")
async def update_department(dept_id: str, body: DepartmentUpdate, current_user: User = Depends(get_current_user)):
    async with get_session() as session:
        result = await session.execute(select(Department).where(Department.id == dept_id))
        dept = result.scalar_one_or_none()
        if not dept:
            raise HTTPException(status_code=404, detail="Department not found")
        if dept.company_id != current_user.company_id:
            raise HTTPException(status_code=403, detail="Forbidden")
        
        if body.name is not None: dept.name = body.name
        if body.current_headcount is not None: dept.current_headcount = body.current_headcount
        
        await session.commit()
        return {"status": "success"}


@router.delete("/departments/{dept_id}")
async def delete_department(dept_id: str, current_user: User = Depends(get_current_user)):
    async with get_session() as session:
        result = await session.execute(select(Department).where(Department.id == dept_id))
        dept = result.scalar_one_or_none()
        if not dept:
            raise HTTPException(status_code=404, detail="Department not found")
        if dept.company_id != current_user.company_id:
            raise HTTPException(status_code=403, detail="Forbidden")
        await session.delete(dept)
        await session.commit()
        return {"status": "deleted"}
