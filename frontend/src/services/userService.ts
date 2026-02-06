import api from "./api";

export interface UserProfile {
  displayName: string;
  email: string;
  profileImageUrl: string;
}

// Get latest profile from DB
export async function fetchUserProfile(): Promise<UserProfile> {
  const { data } = await api.get<UserProfile>("/api/user/me");
  return data;
}

// Update profile in DB
export async function updateUserProfile(name: string, photoUrl: string): Promise<UserProfile> {
  const { data } = await api.put<UserProfile>("/api/user/me", {
    displayName: name,
    profileImageUrl: photoUrl
  });
  return data;
}