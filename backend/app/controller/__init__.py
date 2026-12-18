from app.controller.admin_controller import router as admin_router
from app.controller.public_controller import router as public_router
from app.controller.student_controller import router as student_router

__all__ = ["admin_router", "public_router", "student_router"]
