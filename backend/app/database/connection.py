from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from sqlalchemy.pool import NullPool

from app.core.config import settings


def _build_engine():
    database_url = settings.DATABASE_URL
    connect_args = {}

    # Supabase's session pooler (port 5432) caps at 15 clients; use the transaction
    # pooler (port 6543) with prepared statements disabled for serverless compatibility.
    if "pooler.supabase.com:5432" in database_url:
        database_url = database_url.replace(
            "pooler.supabase.com:5432",
            "pooler.supabase.com:6543",
            1,
        )

    if "pooler.supabase.com:6543" in database_url:
        connect_args["prepare_threshold"] = None

    return create_engine(
        database_url,
        poolclass=NullPool,
        connect_args=connect_args,
    )


engine = _build_engine()


SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


class Base(DeclarativeBase):
    pass


def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()
 
