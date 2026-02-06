import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "../ui/Navbar";

const AppLayout: React.FC = () => {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
};

export default AppLayout;
