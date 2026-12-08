
import { useEffect, useState } from 'react'
import Cropper from 'react-easy-crop'
import './NotesDashboard.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'


async function getCroppedImage(imageSrc, pixelCrop) {
    const image = new Image()
    image.src = imageSrc

    await image.decode()

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')

    if (!context) {
        throw new Error('Unable to process the image.')
    }

    canvas.width = pixelCrop.width
    canvas.height = pixelCrop.height

    context.drawImage(
        image,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        pixelCrop.width,
        pixelCrop.height
    )

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => {
                if (!blob) {
                    reject(new Error('Unable to crop image.'))
                    return
                }

                resolve(blob)
            },
            'image/jpeg',
            0.92
        )
    })
}


function NotesDashboard({ token, onLogout }) {
    const [notes, setNotes] = useState([])
    const [allNotes, setAllNotes] = useState([])

    const [search, setSearch] = useState('')
    const [sort, setSort] = useState('newest')
    const [viewMode, setViewMode] = useState('grid')

    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [editingId, setEditingId] = useState(null)

    const [loading, setLoading] = useState(true)
    const [message, setMessage] = useState('')

    // My Account state
    const [activePage, setActivePage] = useState('dashboard')
    const [profile, setProfile] = useState(null)
    const [profileName, setProfileName] = useState('')
    const [profileEmail, setProfileEmail] = useState('')
    const [profileLoading, setProfileLoading] = useState(false)
    const [profileSaving, setProfileSaving] = useState(false)
    const [profileMessage, setProfileMessage] = useState('')
    const [selectedPhoto, setSelectedPhoto] = useState(null)
    const [photoPreview, setPhotoPreview] = useState('')
    const [photoUploading, setPhotoUploading] = useState(false)

    // Image cropping state
    const [cropImage, setCropImage] = useState('')
    const [crop, setCrop] = useState({ x: 0, y: 0 })
    const [zoom, setZoom] = useState(1)
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
    const [showCropper, setShowCropper] = useState(false)
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmNewPassword, setConfirmNewPassword] = useState('')
    const [passwordSaving, setPasswordSaving] = useState(false)
    const [passwordMessage, setPasswordMessage] = useState('')

    // Load notes from backend
    async function loadNotes() {
        setLoading(true)

        try {
            const params = new URLSearchParams({
                search: search,
                sort: sort,
            })

            const response = await fetch(
                `${API_URL}/notes/?${params.toString()}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            const allResponse = await fetch(
                `${API_URL}/notes/?sort=newest`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            const data = await response.json()
            const allData = await allResponse.json()

            if (!response.ok) {
                throw new Error(data.detail || 'Unable to load notes.')
            }

            if (!allResponse.ok) {
                throw new Error(
                    allData.detail || 'Unable to load dashboard.'
                )
            }

            setNotes(data)
            setAllNotes(allData)

        } catch (error) {
            setMessage(error.message)
        } finally {
            setLoading(false)
        }
    }

    // Reload when search, sorting or token changes
    useEffect(() => {
        loadNotes()
    }, [search, sort, token])

    // Load the current user's profile
    async function loadProfile() {
        setProfileLoading(true)
        setProfileMessage('')

        try {
            const response = await fetch(`${API_URL}/users/me`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.detail || 'Unable to load your profile.'
                )
            }

            setProfile(data)
            setProfileName(data.name || '')
            setProfileEmail(data.email || '')

        } catch (error) {
            setProfileMessage(error.message)
        } finally {
            setProfileLoading(false)
        }
    }

    // Open My Account
    function openAccount() {
        setActivePage('account')
        loadProfile()
    }

    // Update profile
    async function handleProfileSave(event) {
        event.preventDefault()
        setProfileMessage('')

        if (!profileName.trim()) {
            setProfileMessage('Name cannot be empty.')
            return
        }

        setProfileSaving(true)

        try {
            const response = await fetch(`${API_URL}/users/me`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    name: profileName.trim(),
                    email: profileEmail.trim(),
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.detail || 'Unable to update your profile.'
                )
            }

            // Update displayed profile details
            setProfile({
                ...profile,
                name: data.name,
                email: data.email,
                profile_photo: data.profile_photo,
            })

            setProfileName(data.name)
            setProfileEmail(data.email)

            setProfileMessage('Profile updated successfully.')

        } catch (error) {
            setProfileMessage(error.message)
        } finally {
            setProfileSaving(false)
        }
    }


    async function handlePasswordChange(event) {
        event.preventDefault()
        setPasswordMessage('')

        if (newPassword !== confirmNewPassword) {
            setPasswordMessage('New passwords do not match.')
            return
        }

        if (newPassword.length < 8) {
            setPasswordMessage('New password must contain at least 8 characters.')
            return
        }

        setPasswordSaving(true)

        try {
            const response = await fetch(
                `${API_URL}/users/me/change-password`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        current_password: currentPassword,
                        new_password: newPassword,
                    }),
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.detail || 'Unable to change password.'
                )
            }

            setCurrentPassword('')
            setNewPassword('')
            setConfirmNewPassword('')

            setPasswordMessage('Password changed successfully.')

        } catch (error) {
            setPasswordMessage(error.message)
        } finally {
            setPasswordSaving(false)
        }
    }


    function handlePhotoSelect(event) {
        const file = event.target.files[0]

        if (!file) return

        const allowedTypes = [
            'image/jpeg',
            'image/png',
            'image/webp'
        ]

        if (!allowedTypes.includes(file.type)) {
            setProfileMessage('Please select a JPG, PNG or WEBP image.')
            event.target.value = ''
            return
        }

        if (file.size > 2 * 1024 * 1024) {
            setProfileMessage('Image size must not exceed 2 MB.')
            event.target.value = ''
            return
        }

        if (cropImage) {
            URL.revokeObjectURL(cropImage)
        }

        const imageUrl = URL.createObjectURL(file)

        setCropImage(imageUrl)
        setCrop({ x: 0, y: 0 })
        setZoom(1)
        setCroppedAreaPixels(null)
        setShowCropper(true)
        setProfileMessage('')
        event.target.value = ''
    }

    function handleCropComplete(croppedArea, croppedAreaPixels) {
        setCroppedAreaPixels(croppedAreaPixels)
    }

    async function handleCropSave() {
        if (!cropImage || !croppedAreaPixels) {
            setProfileMessage('Please select an image to crop.')
            return
        }

        try {
            const croppedBlob = await getCroppedImage(
                cropImage,
                croppedAreaPixels
            )

            if (croppedBlob.size > 2 * 1024 * 1024) {
                setProfileMessage(
                    'Cropped image exceeds 2 MB. Please reduce the zoom or choose another image.'
                )
                return
            }

            const croppedFile = new File(
                [croppedBlob],
                'profile-photo.jpg',
                { type: 'image/jpeg' }
            )

            const previewUrl = URL.createObjectURL(croppedFile)

            if (photoPreview) {
                URL.revokeObjectURL(photoPreview)
            }

            setSelectedPhoto(croppedFile)
            setPhotoPreview(previewUrl)

            URL.revokeObjectURL(cropImage)
            setCropImage('')
            setShowCropper(false)

            setProfileMessage('Image cropped. Click Upload Photo to save it.')
        } catch (error) {
            setProfileMessage(error.message || 'Unable to crop image.')
        }
    }

    function handleCropCancel() {
        if (cropImage) {
            URL.revokeObjectURL(cropImage)
        }

        setCropImage('')
        setShowCropper(false)
        setCroppedAreaPixels(null)
    }

    async function handlePhotoUpload(event) {
        event.preventDefault()

        if (!selectedPhoto) {
            setProfileMessage('Please select and crop a photo first.')
            return
        }

        setPhotoUploading(true)
        setProfileMessage('')

        try {
            const formData = new FormData()
            formData.append('file', selectedPhoto)

            const response = await fetch(
                `${API_URL}/users/me/profile-photo`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                    body: formData,
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.detail || 'Unable to upload profile photo.'
                )
            }

            setProfile({
                ...profile,
                profile_photo: data.profile_photo,
            })

            if (photoPreview) {
                URL.revokeObjectURL(photoPreview)
            }

            setSelectedPhoto(null)
            setPhotoPreview('')

            setProfileMessage('Profile photo uploaded successfully.')
        } catch (error) {
            setProfileMessage(error.message)
        } finally {
            setPhotoUploading(false)
        }
    }

    // Create or update note
    async function handleSave(event) {
        event.preventDefault()
        setMessage('')

        const endpoint = editingId
            ? `${API_URL}/notes/${editingId}`
            : `${API_URL}/notes/`

        const wasEditing = editingId !== null

        try {
            const response = await fetch(endpoint, {
                method: wasEditing ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    title: title,
                    content: content,
                }),
            })

            const data = response.status === 204
                ? null
                : await response.json()

            if (!response.ok) {
                throw new Error(
                    data?.detail || 'Unable to save note.'
                )
            }

            setTitle('')
            setContent('')
            setEditingId(null)

            await loadNotes()

            setMessage(
                wasEditing ? 'Note updated.' : 'Note created.'
            )

        } catch (error) {
            setMessage(error.message)
        }
    }

    // Start editing
    function startEditing(note) {
        setEditingId(note.id)
        setTitle(note.title)
        setContent(note.content)
        setMessage('')

        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        })
    }

    // Cancel editing
    function cancelEditing() {
        setEditingId(null)
        setTitle('')
        setContent('')
        setMessage('')
    }

    // Delete note
    async function deleteNote(noteId) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this note?'
        )

        if (!confirmed) return

        try {
            const response = await fetch(
                `${API_URL}/notes/${noteId}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {
                const data = await response.json()

                throw new Error(
                    data.detail || 'Unable to delete note.'
                )
            }

            await loadNotes()
            setMessage('Note deleted.')

        } catch (error) {
            setMessage(error.message)
        }
    }

    // Display the three newest notes
    const recentNotes = allNotes.slice(0, 3)

    return (
        <main className="dashboard">

            {/* Header */}
            <header className="dashboard-header">
                <div className="dashboard-brand">
                    <div className="brand-icon">M</div>
                    <span>MyDesk</span>
                </div>

                <div className="header-actions">
                    <button
                        type="button"
                        className="account-button"
                        onClick={openAccount}
                    >
                        My Account
                    </button>

                    <button
                        className="logout-button"
                        onClick={onLogout}
                    >
                        Log out
                    </button>
                </div>
            </header>

            {/* My Account page */}
            {activePage === 'account' ? (

                <section className="account-page">

                    <div className="account-heading">
                        <p className="dashboard-eyebrow">
                            YOUR PERSONAL SPACE
                        </p>

                        <h1>My Account</h1>

                        <p className="dashboard-subtitle">
                            View and update your personal information.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="back-button"
                        onClick={() => setActivePage('dashboard')}
                    >
                        ← Back to Dashboard
                    </button>

                    <section className="account-card">

                        <h2>Profile Information</h2>

                        {profileLoading ? (
                            <p>Loading your profile...</p>
                        ) : profile ? (
                            <>
                                <div className="profile-avatar">
                                    {photoPreview ? (
                                        <img src={photoPreview} alt="Selected profile preview" />
                                    ) : profile.profile_photo ? (
                                        <img
                                            src={
                                                profile.profile_photo.startsWith('http')
                                                    ? profile.profile_photo
                                                    : `${API_URL}${profile.profile_photo}`
                                            }
                                            alt="Profile"
                                        />
                                    ) : (
                                        <span>
                                            {profile.name
                                                ? profile.name.charAt(0).toUpperCase()
                                                : '?'}
                                        </span>
                                    )}
                                </div>
                                <form
                                    className="photo-upload-form"
                                    onSubmit={handlePhotoUpload}
                                >
                                    <label htmlFor="profilePhoto">
                                        Choose profile photo
                                    </label>

                                    <input
                                        id="profilePhoto"
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePhotoSelect}
                                    />

                                    <button
                                        type="submit"
                                        className="save-button"
                                        disabled={!selectedPhoto || photoUploading}
                                    >
                                        {photoUploading ? 'Uploading...' : 'Upload Cropped Photo'}
                                    </button>
                                </form>
                                {showCropper && cropImage && (
                                    <div className="crop-modal">
                                        <div className="crop-modal-content">

                                            <h2>Adjust Profile Photo</h2>

                                            <p>Move and zoom your image to get the desired crop.</p>

                                            <div className="crop-container">
                                                <Cropper
                                                    image={cropImage}
                                                    crop={crop}
                                                    zoom={zoom}
                                                    aspect={1}
                                                    cropShape="round"
                                                    showGrid={true}
                                                    onCropChange={setCrop}
                                                    onZoomChange={setZoom}
                                                    onCropComplete={handleCropComplete}
                                                />
                                            </div>

                                            <div className="crop-zoom">
                                                <label htmlFor="photoZoom">Zoom</label>

                                                <input
                                                    id="photoZoom"
                                                    type="range"
                                                    min={1}
                                                    max={3}
                                                    step={0.1}
                                                    value={zoom}
                                                    onChange={(event) =>
                                                        setZoom(Number(event.target.value))
                                                    }
                                                />
                                            </div>

                                            <div className="crop-actions">
                                                <button
                                                    type="button"
                                                    className="cancel-button"
                                                    onClick={handleCropCancel}
                                                >
                                                    Cancel
                                                </button>

                                                <button
                                                    type="button"
                                                    className="save-button"
                                                    onClick={handleCropSave}
                                                >
                                                    Apply Crop
                                                </button>
                                            </div>

                                        </div>
                                    </div>
                                )}

                                <form
                                    className="profile-form"
                                    onSubmit={handleProfileSave}
                                >
                                    <div className="form-group">
                                        <label htmlFor="profileName">
                                            Full name
                                        </label>

                                        <input
                                            id="profileName"
                                            type="text"
                                            value={profileName}
                                            onChange={(event) =>
                                                setProfileName(event.target.value)
                                            }
                                            required
                                            maxLength={100}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="profileEmail">
                                            Email address
                                        </label>

                                        <input
                                            id="profileEmail"
                                            type="email"
                                            value={profileEmail}
                                            onChange={(event) =>
                                                setProfileEmail(event.target.value)
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="profile-details">
                                        <p>
                                            <strong>User ID:</strong>{' '}
                                            {profile.id}
                                        </p>

                                        <p>
                                            <strong>Account created:</strong>{' '}
                                            {profile.created_at
                                                ? new Date(
                                                    profile.created_at
                                                ).toLocaleDateString()
                                                : 'Not available'}
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        className="save-button"
                                        disabled={profileSaving}
                                    >
                                        {profileSaving
                                            ? 'Saving...'
                                            : 'Save Changes'}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <p>Unable to display profile information.</p>
                        )}

                        {profileMessage && (
                            <p
                                className="dashboard-message"
                                role="status"
                            >
                                {profileMessage}
                            </p>
                        )}

                        {profile && (
                            <section className="change-password-section">

                                <h2>Change Password</h2>

                                <p className="dashboard-subtitle">
                                    Update your account password securely.
                                </p>

                                <form
                                    className="password-form"
                                    onSubmit={handlePasswordChange}
                                >

                                    <div className="form-group">
                                        <label htmlFor="currentPassword">
                                            Current password
                                        </label>

                                        <input
                                            id="currentPassword"
                                            type="password"
                                            value={currentPassword}
                                            onChange={(event) =>
                                                setCurrentPassword(event.target.value)
                                            }
                                            placeholder="Enter current password"
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="newPassword">
                                            New password
                                        </label>

                                        <input
                                            id="newPassword"
                                            type="password"
                                            value={newPassword}
                                            onChange={(event) =>
                                                setNewPassword(event.target.value)
                                            }
                                            placeholder="Enter new password"
                                            minLength={8}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="confirmNewPassword">
                                            Confirm new password
                                        </label>

                                        <input
                                            id="confirmNewPassword"
                                            type="password"
                                            value={confirmNewPassword}
                                            onChange={(event) =>
                                                setConfirmNewPassword(event.target.value)
                                            }
                                            placeholder="Re-enter new password"
                                            minLength={8}
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="save-button"
                                        disabled={passwordSaving}
                                    >
                                        {passwordSaving
                                            ? 'Updating...'
                                            : 'Change Password'}
                                    </button>

                                    {passwordMessage && (
                                        <p className="dashboard-message" role="status">
                                            {passwordMessage}
                                        </p>
                                    )}

                                </form>

                            </section>
                        )}


                    </section>

                </section>

            ) : (

                /* Dashboard page */
                <section className="dashboard-content">

                    {/* Dashboard heading */}
                    <div className="dashboard-heading">
                        <div>
                            <p className="dashboard-eyebrow">
                                YOUR PERSONAL SPACE
                            </p>

                            <h1>Dashboard</h1>

                            <p className="dashboard-subtitle">
                                Capture your thoughts and keep everything organized.
                            </p>
                        </div>
                    </div>

                    {/* Statistics */}
                    <section className="dashboard-stats">

                        <article className="stat-card">
                            <p>Total Notes</p>
                            <h2>{allNotes.length}</h2>
                            <span>Notes in your account</span>
                        </article>

                        <article className="stat-card">
                            <p>Recently Created</p>
                            <h2>{recentNotes.length}</h2>
                            <span>Your three latest notes (maximum)</span>
                        </article>

                    </section>

                    {/* Recently created notes */}
                    <section className="recent-notes-section">

                        <div className="section-heading">
                            <h2>Recently Created</h2>
                            <span>Latest notes</span>
                        </div>

                        {loading ? (
                            <p className="empty-message">
                                Loading recent notes...
                            </p>
                        ) : recentNotes.length === 0 ? (
                            <div className="empty-notes">
                                <h3>No recent notes</h3>
                                <p>
                                    Create your first note to see it here.
                                </p>
                            </div>
                        ) : (
                            <div className="recent-notes-grid">
                                {recentNotes.map((note) => (
                                    <article
                                        className="recent-note-card"
                                        key={note.id}
                                    >
                                        <h3>{note.title}</h3>

                                        <p className="note-content">
                                            {note.content}
                                        </p>

                                        <p className="note-date">
                                            Created: {new Date(
                                                note.created_at
                                            ).toLocaleString()}
                                        </p>
                                    </article>
                                ))}
                            </div>
                        )}

                    </section>

                    {/* Create or edit note */}
                    <section className="note-editor">

                        <h2>
                            {editingId
                                ? 'Edit note'
                                : 'Create a new note'}
                        </h2>

                        <form onSubmit={handleSave}>

                            <input
                                type="text"
                                placeholder="Note title"
                                value={title}
                                onChange={(event) =>
                                    setTitle(event.target.value)
                                }
                                required
                                maxLength={255}
                            />

                            <textarea
                                placeholder="Write your thoughts here..."
                                value={content}
                                onChange={(event) =>
                                    setContent(event.target.value)
                                }
                                required
                                rows={5}
                            />

                            <div className="editor-actions">

                                {editingId && (
                                    <button
                                        type="button"
                                        className="cancel-button"
                                        onClick={cancelEditing}
                                    >
                                        Cancel
                                    </button>
                                )}

                                <button
                                    type="submit"
                                    className="save-button"
                                >
                                    {editingId
                                        ? 'Update note'
                                        : 'Save note'}
                                </button>

                            </div>

                        </form>
                    </section>

                    {/* My Notes */}
                    <section className="notes-section">

                        <div className="section-heading">
                            <h2>My Notes</h2>

                            <span className="note-count">
                                {allNotes.length}{' '}
                                {allNotes.length === 1 ? 'note' : 'notes'}
                            </span>
                        </div>

                        {/* Search, sorting and view controls */}
                        <div className="notes-toolbar">

                            <input
                                type="search"
                                placeholder="Search your notes..."
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />

                            <select
                                value={sort}
                                onChange={(event) =>
                                    setSort(event.target.value)
                                }
                            >
                                <option value="newest">
                                    Newest first
                                </option>

                                <option value="oldest">
                                    Oldest first
                                </option>
                            </select>

                            <div className="view-toggle">

                                <button
                                    type="button"
                                    className={
                                        viewMode === 'grid' ? 'active' : ''
                                    }
                                    onClick={() => setViewMode('grid')}
                                >
                                    Grid
                                </button>

                                <button
                                    type="button"
                                    className={
                                        viewMode === 'list' ? 'active' : ''
                                    }
                                    onClick={() => setViewMode('list')}
                                >
                                    List
                                </button>

                            </div>

                        </div>

                        {/* Status message */}
                        {message && (
                            <p
                                className="dashboard-message"
                                role="status"
                            >
                                {message}
                            </p>
                        )}

                        {/* Notes display */}
                        {loading ? (
                            <p className="empty-message">
                                Loading notes...
                            </p>
                        ) : notes.length === 0 ? (
                            <div className="empty-notes">
                                <h3>No notes found</h3>

                                <p>
                                    {search
                                        ? 'Try a different search term.'
                                        : 'Create your first note above.'}
                                </p>
                            </div>
                        ) : (
                            <div
                                className={`notes-grid ${viewMode === 'list'
                                    ? 'notes-list'
                                    : ''
                                    }`}
                            >

                                {notes.map((note) => (
                                    <article
                                        className="note-card"
                                        key={note.id}
                                    >
                                        <h3>{note.title}</h3>

                                        <p className="note-content">
                                            {note.content}
                                        </p>

                                        <p className="note-date">
                                            {new Date(
                                                note.updated_at
                                            ).toLocaleString()}
                                        </p>

                                        <div className="note-actions">

                                            <button
                                                onClick={() =>
                                                    startEditing(note)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="delete-button"
                                                onClick={() =>
                                                    deleteNote(note.id)
                                                }
                                            >
                                                Delete
                                            </button>

                                        </div>
                                    </article>
                                ))}

                            </div>
                        )}

                    </section>

                </section>
            )}

        </main>
    )
}

export default NotesDashboard
