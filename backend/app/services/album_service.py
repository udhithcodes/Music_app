from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.album import Album
from app.models.enums import UserRole
from app.models.user import User
from app.repositories import album_repository
from app.schemas.album import AlbumCreate, AlbumUpdate


def create_album(
    db: Session,
    current_user: User,
    data: AlbumCreate,
):
    """Create a new album owned by the authenticated creator."""
    album = Album(
        name=data.name,
        artist=data.artist,
        description=data.description,
        cover_image_url=data.cover_image_url,
        release_date=data.release_date,
        creator_id=current_user.id,
    )
    return album_repository.create_album(db, album)


def get_all_albums(
    db: Session,
    skip: int = 0,
    limit: int = 10,
):
    """Return a paginated list of albums."""
    return album_repository.get_all_albums(db, skip, limit)


def get_my_albums(
    db: Session,
    current_user: User,
):
    """Return all albums created by the authenticated creator."""
    return album_repository.get_albums_by_creator(db, current_user.id)


def get_album(
    db: Session,
    album_id: int,
):
    """Fetch a single album by ID or raise 404 if not found."""
    album = album_repository.get_album_by_id(db, album_id)
    if not album:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Album not found",
        )
    return album


def update_album(
    db: Session,
    current_user: User,
    album_id: int,
    data: AlbumUpdate,
):
    """Update an album if the authenticated user is its creator."""
    album = get_album(db, album_id)
    if album.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own albums",
        )

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(album, field, value)

    return album_repository.update_album(db, album)


def delete_album(
    db: Session,
    current_user: User,
    album_id: int,
):
    """Delete an album if the authenticated user is its creator or an admin."""
    album = get_album(db, album_id)
    is_owner = album.creator_id == current_user.id
    is_admin = current_user.role == UserRole.ADMIN
    if not is_owner and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete this album",
        )

    album_repository.delete_album(db, album)
    return {"message": "Album deleted successfully"}
