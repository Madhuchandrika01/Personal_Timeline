import React from "react";
import { NavLink } from "react-router-dom";
import { useAuthContext } from "../../context/AuthContext";

const Navbar: React.FC = () => {
  const { user, logout } = useAuthContext();

  return (
    <header className="navbar">
      <div className="brand">
        <NavLink to="/dashboard">Personal Timeline</NavLink>
      </div>

      <nav className="navlinks">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/timeline">Timeline</NavLink>
        <NavLink to="/categories">Categories</NavLink>
        <NavLink to="/search">Search</NavLink>
        <NavLink to="/settings">Settings</NavLink>
        <NavLink to="/profile">Profile</NavLink>
      </nav>

      <div className="userbox">
        {user && <span>Hello, {user.name || user.email}</span>}
        <button className="btn" onClick={logout}>Logout</button>
      </div>
    </header>
  );
};

export default Navbar;
