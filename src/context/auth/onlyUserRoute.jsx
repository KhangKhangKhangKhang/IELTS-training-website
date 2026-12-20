import { Navigate } from "react-router-dom";
import { useAuth } from "../authContext";
import { getRoleHomePath } from "@/lib/onboardingState";

const OnlyUserRoute = ({ children }) => {
  const { user } = useAuth();

  if (user?.role !== "USER") {
    return <Navigate to={getRoleHomePath(user?.role)} replace />;
  }

  return children;
};

export default OnlyUserRoute;