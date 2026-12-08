
"""add name and profile photo to users

Revision ID: aa3c95d24225
Revises: 7462645bdf7b
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'aa3c95d24225'
down_revision: Union[str, Sequence[str], None] = '7462645bdf7b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add name temporarily as nullable
    op.add_column(
        'users',
        sa.Column('name', sa.String(length=100), nullable=True)
    )

    # Give existing users an empty name
    op.execute(
        sa.text("UPDATE users SET name = '' WHERE name IS NULL")
    )

    # Make name mandatory
    op.alter_column(
        'users',
        'name',
        existing_type=sa.String(length=100),
        nullable=False
    )

    # Add optional profile photo
    op.add_column(
        'users',
        sa.Column('profile_photo', sa.String(length=500), nullable=True)
    )


def downgrade() -> None:
    op.drop_column('users', 'profile_photo')
    op.drop_column('users', 'name')
