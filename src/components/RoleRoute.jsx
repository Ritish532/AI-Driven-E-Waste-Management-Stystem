import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RoleRoute = ({ children, allowedRoles }) => {
    const { currentUser } = useAuth();

    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }

    // Default role is 'user' if not explicitly set
    const userRole = currentUser.role || 'user';

    if (!allowedRoles.includes(userRole)) {
        // Redirect to a default dashboard if role is not authorized
        if (userRole === 'admin') return <Navigate to="/admin-dashboard" replace />;
        if (userRole === 'collector') return <Navigate to="/collector-dashboard" replace />;
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

export default RoleRoute;
