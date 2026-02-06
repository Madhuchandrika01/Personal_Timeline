import React, { useEffect, useState } from "react";
import { useAuthContext } from "../context/AuthContext";
import { fetchTimeline, uploadImageFile } from "../services/timeline";
import { fetchUserProfile, updateUserProfile } from "../services/userService";

const ProfilePage: React.FC = () => {
  const { user, logout } = useAuthContext();
  
  const [entryCount, setEntryCount] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true); // Initial state is true
  
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [bio, setBio] = useState(() => localStorage.getItem("profile_bio") || "This is my personal digital journal.");

  useEffect(() => {
    if (!user) {
      setLoading(false); // Stop loading if no user
      return;
    }

    // 1. Load Timeline Count
    fetchTimeline().then(data => setEntryCount(data.length)).catch(() => {});

    // 2. Load User Profile from Backend
    fetchUserProfile()
      .then((data) => {
        setDisplayName(data.displayName || user.name || "");
        setEmail(data.email || user.email || "");
        setPhotoUrl(data.profileImageUrl || user.picture || "");
        setLoading(false); // Set loading to false on success
      })
      .catch(() => {
        // Fallback to user data if API fails, then stop loading
        setDisplayName(user.name || "");
        setEmail(user.email || "");
        setPhotoUrl(user.picture || "");
        setLoading(false); // Set loading to false on error
      });
  }, [user]);

  // File Upload Handler
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      try {
        const url = await uploadImageFile(files[0]);
        setPhotoUrl(url);
      } catch (error) {
        alert("Failed to upload photo.");
      }
    }
  };

  // Remove Photo Handler
  const handleRemovePhoto = () => {
    if (confirm("Remove profile photo?")) {
      setPhotoUrl("");
    }
  };

  // Save Changes
  const handleSave = async () => {
    try {
      await updateUserProfile(displayName, photoUrl);
      localStorage.setItem("profile_bio", bio);
      setIsEditing(false);
    } catch (error) {
      alert("Failed to save profile.");
    }
  };

  if (!user) return <div className="container"><p>Please log in.</p></div>;

  const finalAvatar = photoUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=2a3658&color=fff`;

  return (
    <div className="container" style={{ maxWidth: "1200px" }}>
      
      {/* Conditional rendering based on loading state */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "50px" }}>
          <p className="muted">Loading profile...</p>
        </div>
      ) : (
        <>
          {/* Header Banner */}
          <div style={{ height: "160px", background: "linear-gradient(90deg, #1f2937 0%, #4b5563 100%)", borderRadius: "12px 12px 0 0", position: "relative", marginBottom: "60px" }}>
            <div style={{ position: "absolute", bottom: "-50px", left: "30px", padding: "4px", background: "#121212", borderRadius: "50%" }}>
              <img 
                src={finalAvatar} 
                alt="Profile" 
                style={{ width: "120px", height: "120px", borderRadius: "50%", objectFit: "cover", display: "block" }} 
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: "24px", alignItems: "start" }}>
            
            {/* Left Card (Compact) */}
            <div className="card" style={{ padding: "20px" }}>
              <h2 style={{ margin: "0 0 5px 0", fontSize: "1.4rem" }}>{displayName}</h2>
              <p className="muted" style={{ margin: "0 0 15px 0" }}>Timeline Owner</p>
              
              <div style={{ display: "flex", gap: "10px", marginBottom: "20px" }}>
                 <span className="tag" style={{ backgroundColor: "#2fa972", color: "white", border: "none", padding: "2px 8px" }}>Online</span>
                 <span className="tag" style={{ padding: "2px 8px" }}>Personal Account</span>
              </div>

              <hr style={{ borderColor: "#2e3440", opacity: 0.5, margin: "15px 0" }} />

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="muted" style={{ fontSize: "0.9rem" }}>Total Memories</span>
                    <span style={{ fontWeight: "bold", fontSize: "1.1rem" }}>{entryCount}</span>
                 </div>
              </div>
            </div>

            {/* Right Card (Compact) */}
            <div className="card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "15px" }}>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Profile Details</h3>
                {!isEditing && <button className="btn btn-inline" onClick={() => setIsEditing(true)} style={{fontSize: "0.85rem", padding: "5px 10px"}}>Edit Profile</button>}
              </div>

              <div className="form-grid" style={{ gap: "15px" }}>
                
                {/* Upload Section (Visible only in Edit Mode) */}
                {isEditing && (
                    <div style={{ padding: "12px", border: "1px solid #333", borderRadius: "8px", backgroundColor: "#1e232e" }}>
                        <div className="muted" style={{ marginBottom: "8px", color: "#7aa2ff", fontWeight: "600", fontSize: "0.85rem" }}>Update Photo</div>
                        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="input" style={{ padding: "5px", fontSize: "0.85rem" }} />
                            
                            {photoUrl && (
                                <button type="button" className="btn btn-danger" style={{ padding: "5px 10px", fontSize: "0.8rem" }} onClick={handleRemovePhoto}>
                                    Remove
                                </button>
                            )}
                        </div>
                    </div>
                )}

                <div className="row-wrap" style={{ gap: "15px" }}>
                  <label className="label-grow">
                    <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "5px" }}>Display Name</div>
                    <input className="input" style={{ padding: "8px" }} value={displayName} disabled={!isEditing} onChange={e => setDisplayName(e.target.value)} />
                  </label>

                  <label className="label-grow">
                    <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "5px" }}>Email Address</div>
                    <input className="input" style={{ padding: "8px" }} value={email} disabled />
                  </label>
                </div>

                <label>
                  <div className="muted" style={{ fontSize: "0.85rem", marginBottom: "5px" }}>About my timeline</div>
                  <textarea className="textarea" rows={3} style={{ padding: "8px" }} disabled={!isEditing} value={bio} onChange={e => setBio(e.target.value)} />
                </label>

                {isEditing && (
                    <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                        <button className="btn btn-inline btn-success" onClick={handleSave} style={{fontSize: "0.85rem", padding: "6px 12px"}}>Save Changes</button>
                        <button className="btn btn-inline" onClick={() => window.location.reload()} style={{fontSize: "0.85rem", padding: "6px 12px"}}>Cancel</button>
                    </div>
                )}
              </div>

              <h3 style={{ margin: "25px 0 10px 0", fontSize: "1rem" }}>Actions</h3>
              <button className="btn btn-inline btn-danger" onClick={logout} style={{ padding: "6px 12px", fontSize: "0.85rem" }}>Sign Out</button>
            </div>
          </div>
        </>
      )}

      <style>{`
        @media (max-width: 900px) {
          div[style*="grid-template-columns"] {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ProfilePage;