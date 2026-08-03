import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Train, LogOut, User, LayoutDashboard, History } from 'lucide-react';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <Link to="/" className="nav-brand">
                <Train size={28} />
                ixigo clone
            </Link>

            <div className="nav-links">
                {user ? (
                    <>
                        <Link to="/dashboard" className="nav-link flex items-center gap-2">
                            <LayoutDashboard size={18} /> Dashboard
                        </Link>
                        <Link to="/history" className="nav-link flex items-center gap-2">
                            <History size={18} /> My Bookings
                        </Link>
                        {user.role === 'admin' && (
                            <Link to="/admin" className="nav-link flex items-center gap-2 text-danger">
                                Admin Panel
                            </Link>
                        )}
                        <div className="flex items-center gap-4 ml-4">
                            <span className="flex items-center gap-2 font-semibold">
                                <User size={18} /> {user.name}
                            </span>
                            <button onClick={handleLogout} className="btn btn-outline flex items-center gap-2">
                                <LogOut size={16} /> Logout
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="btn btn-outline">Login</Link>
                        <Link to="/register" className="btn btn-primary">Sign Up</Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
