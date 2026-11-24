import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {

    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {

        try {

            await logout();
            navigate("/login");

        } catch (error) {

            console.error("Logout failed:", error);

        }
    };

    return (

        <nav className="navbar">

            <div className="navbar-brand">
                <h2>Asset Management</h2>
            </div>

            <div className="navbar-right">

                <div className="navbar-user">

                    <span className="user-name">
                        {user?.name}
                    </span>

                    <span className="user-role">
                        {user?.role}
                    </span>

                </div>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>

            </div>

        </nav>

    );
};

export default Navbar;