import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { introspectAPI } from "@/services/apiAuth";
import { userProfileAPI } from "@/services/apiUser";
import { refreshAccessToken } from "@/services/axios.custom";
import Cookies from "js-cookie";
const AuthContext = createContext(null);

const safeParseCookie = (key) => {
  try {
    const v = Cookies.get(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => safeParseCookie("user") ?? "");
  const [isAuth, setIsAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedUser = safeParseCookie("user");
        const token = Cookies.get("accessToken");
        const isActive = token && (await introspectAPI(token))?.data?.active;
        const authenticated = Boolean(
          storedUser && (isActive || (await refreshAccessToken())),
        );
        setIsAuth(authenticated);
        setUser(authenticated ? storedUser : null);
        if (!authenticated) Cookies.remove("accessToken");
      } catch {
        setIsAuth(false);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  // Hydrate display profile fields (nameUser, avatar, email) so navbar shows real info after login
  useEffect(() => {
    if (!isAuth || !user?.idUser || user?.nameUser) return undefined;
    let cancelled = false;
    userProfileAPI(user.idUser)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res;
        if (!data?.idUser) return;
        setUser((prev) => {
          if (!prev || prev.idUser !== data.idUser) return prev;
          const merged = {
            ...prev,
            nameUser: data.nameUser ?? prev.nameUser,
            email: data.email ?? prev.email,
            avatar: data.avatar ?? prev.avatar,
          };
          Cookies.set("user", JSON.stringify(merged));
          return merged;
        });
      })
      .catch(() => {
        /* ignore hydration failure */
      });
    return () => {
      cancelled = true;
    };
  }, [isAuth, user?.idUser, user?.nameUser]);

  const value = useMemo(
    () => ({ user, isAuth, loading, setUser, setIsAuth }),
    [user, isAuth, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components -- Keep the context hook with its provider.
export const useAuth = () => useContext(AuthContext);
