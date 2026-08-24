import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { deleteAccount } from "../services/authApi";
import { toast } from "react-toastify";
import "./Profile.css";

function getResponseErrorMessage(error: unknown): string | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const response = (error as { response?: { data?: { message?: string } } }).response
    return response?.data?.message
  }

  return undefined
}

function Profile() {
  const { user, logout, updateProfile, changePassword } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || "");
  const [email, setEmail] = useState(user?.email || "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");

  const [editingProfile, setEditingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleUpdateProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      await updateProfile(username, email);

      toast.success("Profile updated successfully");
      setEditingProfile(false);
    } catch (error) {
      toast.error(getResponseErrorMessage(error) || "Could not update profile");
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      await changePassword(currentPassword, newPassword);

      toast.success("Password changed successfully");

      setCurrentPassword("");
      setNewPassword("");
      setChangingPassword(false);
    } catch (error) {
      toast.error(getResponseErrorMessage(error) || "Could not change password");
    }
  };

  const handleDeleteAccount = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const confirmed = window.confirm(
      "Are you sure you want to permanently delete your account? This will also delete your watchlist, favorites, and reviews. This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      await deleteAccount(deletePassword);

      toast.success("Account deleted successfully");

      navigate("/");

      // Clear auth state and cookie
      await logout();
    } catch (error) {
      toast.error(getResponseErrorMessage(error) || "Could not delete account");
    }
  };

  return (
    <div className="page">
      <h1 className="page-title">My Profile</h1>

      <div className="profile-card">
        <div className="profile-avatar">
          {user?.username?.charAt(0).toUpperCase()}
        </div>

        <h2 className="profile-name">{user?.username}</h2>

        <p className="profile-email">{user?.email}</p>

        <p className="profile-since">
          Member since{" "}
          {user?.createdAt
            ? new Date(user.createdAt).toLocaleDateString()
            : "Recently"}
        </p>

        <div className="profile-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              setEditingProfile(!editingProfile);
              setChangingPassword(false);
              setDeletingAccount(false);
            }}
          >
            {editingProfile ? "Cancel" : "Edit Profile"}
          </button>

          <button
            className="btn btn-outline"
            onClick={() => {
              setChangingPassword(!changingPassword);
              setEditingProfile(false);
              setDeletingAccount(false);
            }}
          >
            {changingPassword ? "Cancel" : "Change Password"}
          </button>

          <button
            className="btn btn-danger"
            onClick={() => {
              setDeletingAccount(!deletingAccount);
              setEditingProfile(false);
              setChangingPassword(false);
            }}
          >
            {deletingAccount ? "Cancel" : "Delete Account"}
          </button>
        </div>

        {editingProfile && (
          <form
            className="profile-form"
            onSubmit={handleUpdateProfile}
          >
            <h3>Edit Profile</h3>

            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <button className="btn btn-primary" type="submit">
              Save Changes
            </button>
          </form>
        )}

        {changingPassword && (
          <form
            className="profile-form"
            onSubmit={handleChangePassword}
          >
            <h3>Change Password</h3>

            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) =>
                setCurrentPassword(e.target.value)
              }
              required
            />

            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) =>
                setNewPassword(e.target.value)
              }
              required
            />

            <button className="btn btn-primary" type="submit">
              Update Password
            </button>
          </form>
        )}

        {deletingAccount && (
          <form
            className="profile-form delete-account-form"
            onSubmit={handleDeleteAccount}
          >
            <h3>⚠️ Delete Account</h3>

            <p className="delete-warning">
              Enter your current password to permanently delete your
              account, watchlist, favorites, and reviews.
            </p>

            <input
              type="password"
              placeholder="Current Password"
              value={deletePassword}
              onChange={(e) =>
                setDeletePassword(e.target.value)
              }
              required
            />

            <button className="btn btn-danger" type="submit">
              Permanently Delete Account
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Profile;
