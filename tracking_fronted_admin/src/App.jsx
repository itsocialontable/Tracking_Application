import React from "react";
import { Route, Routes } from "react-router-dom";
import AuthGate from "./pages/AuthGate.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Users from "./pages/Users.jsx";
import UserDetail from "./pages/UserDetail.jsx";
import Attendance from "./pages/Attendance.jsx";
import AttendanceSession from "./pages/AttendanceSession.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<AuthGate />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/users" element={<Users />} />
        <Route path="/users/:id" element={<UserDetail />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/attendance/session/:id" element={<AttendanceSession />} />
      </Route>

      <Route path="*" element={<AuthGate />} />
    </Routes>
  );
}
