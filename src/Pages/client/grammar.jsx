import GrammarStudentView from "./grammar/GrammarStudentView";
import GrammarTeacherView from "./grammar/GrammarTeacherView";
import { useAuth } from "@/context/authContext";

const Grammar = () => {
  const { user } = useAuth();
  const isAdminOrTeacher = user?.role === "ADMIN" || user?.role === "GIAOVIEN";
  return isAdminOrTeacher ? <GrammarTeacherView /> : <GrammarStudentView />;
};

export default Grammar;
