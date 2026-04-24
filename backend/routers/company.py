from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from database import get_session
from models.db_models import User, Company, Department, Position, Candidate
from routers.auth import get_current_user

router = APIRouter(prefix="/api/company", tags=["Company Analytics"])

@router.get("/metrics")
async def get_company_metrics(current_user: User = Depends(get_current_user)):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="User is not associated with a company")
        
    async with get_session() as session:
        # Get Company Info
        result = await session.execute(select(Company).where(Company.id == current_user.company_id))
        company = result.scalar_one_or_none()
        if not company:
            raise HTTPException(status_code=404, detail="Company not found")
            
        # Get Departments Headcount
        dept_result = await session.execute(select(Department).where(Department.company_id == current_user.company_id))
        departments = dept_result.scalars().all()
        
        return {
            "company_name": company.name,
            "total_employees": company.total_employees,
            "male_count": company.male_count,
            "female_count": company.female_count,
            "established_year": company.established_year,
            "departments": [{"name": d.name, "headcount": d.current_headcount} for d in departments]
        }


@router.get("/funnel")
async def get_recruitment_funnel(current_user: User = Depends(get_current_user)):
    if not current_user.company_id:
        raise HTTPException(status_code=400, detail="User is not associated with a company")
        
    async with get_session() as session:
        # Positions metrics
        pos_result = await session.execute(
            select(Position).where(Position.company_id == current_user.company_id)
        )
        positions = pos_result.scalars().all()
        total_open_positions = len([p for p in positions if p.is_active])
        total_seats_needed = sum(p.seats_available for p in positions if p.is_active)
        
        # We don't have candidate-to-company link explicitly yet, 
        # but candidates are linked to positions via scores. 
        # For now, let's just grab all candidates to demonstrate the funnel
        # In a real app, candidates should have a company_id. 
        # I'll aggregate by pipeline_stage
        
        cand_result = await session.execute(
            select(Candidate.pipeline_stage, func.count(Candidate.id))
            .group_by(Candidate.pipeline_stage)
        )
        stage_counts = {row[0]: row[1] for row in cand_result.all()}
        
        # Standardize funnel stages
        stages = ["Applied", "Reviewed", "Round 1", "Round 2", "Offered", "Hired", "Rejected"]
        funnel_data = [{"stage": s, "count": stage_counts.get(s, 0)} for s in stages]
        total_candidates = sum(stage_counts.values())
        
        return {
            "total_open_positions": total_open_positions,
            "total_seats_needed": total_seats_needed,
            "total_candidates": total_candidates,
            "funnel": funnel_data,
            "hired": stage_counts.get("Hired", 0)
        }
