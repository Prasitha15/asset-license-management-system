import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Sidebar = () => {

    const { user } = useAuth();

    const adminLinks = [
        {
            name: "Dashboard",
            path: "/admin"
        },
        {
            name: "Assets",
            path: "/admin/assets"
        },
        {
            name: "Licenses",
            path: "/admin/licenses"
        },
        {
            name: "Employees",
            path: "/admin/employees"
        },
        {
            name: "Alerts",
            path: "/admin/alerts"
        },
        {
            name: "Issue Management",
            path: "/admin/issues"
        },
        {
            name: "Audit Logs",
            path: "/admin/audit-logs"
        },
        {
            name: "Pending Recovery",
            path: "/admin/recovery"
        }
    ];

    const employeeLinks = [
        {
            name: "Dashboard",
            path: "/employee"
        },
        {
            name: "My Assets",
            path: "/employee/assets"
        },
        {
            name: "My Licenses",
            path: "/employee/licenses"
        },
        {
            name: "Report Issue",
            path: "/employee/report-issue"
        }
    ];

    const links =
        user?.role === "ADMIN"
            ? adminLinks
            : employeeLinks;

    return (

        <aside className="sidebar">

            <div className="sidebar-heading">

                <h3>
                    {user?.role === "ADMIN"
                        ? "Admin Panel"
                        : "Employee Panel"}
                </h3>

            </div>

            <ul className="sidebar-menu">

                {links.map((link) => (

                    <li key={link.path}>

                        <NavLink
                            to={link.path}
                            end={link.path === "/admin" || link.path === "/employee"}
                            className={({ isActive }) =>
                                isActive ? "sidebar-link active" : "sidebar-link"
                            }
                        >

                            {link.name}

                        </NavLink>

                    </li>

                ))}

            </ul>

        </aside>

    );
};

export default Sidebar;