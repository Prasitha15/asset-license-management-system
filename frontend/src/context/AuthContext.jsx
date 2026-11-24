import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check existing login session when application starts
    useEffect(() => {

        const checkLogin = async () => {

            try {

                const response = await api.get("/auth/me");

                setUser(response.data.user);

            } catch (error) {

                setUser(null);

            } finally {

                setLoading(false);

            }
        };

        checkLogin();

    }, []);

    // Login
    const login = async (email, password) => {

        const response = await api.post("/auth/login", {
            email,
            password
        });

        setUser(response.data.user);

        return response.data.user;
    };

    // Logout
    const logout = async () => {

        try {

            await api.post("/auth/logout");

        } finally {

            setUser(null);

        }
    };

    return (

        <AuthContext.Provider
            value={{
                user,
                loading,
                login,
                logout
            }}
        >

            {children}

        </AuthContext.Provider>

    );
};

// Custom hook
export const useAuth = () => {

    return useContext(AuthContext);

};