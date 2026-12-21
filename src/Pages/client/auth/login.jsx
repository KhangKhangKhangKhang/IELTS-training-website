// Pages/client/auth/login.jsx
// UI adapted from MagicPath "IELTS Auth Screens" · Logic/API calls preserved as-is.
import React, { useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import API from "@/services/axios.custom";
import { loginAPI } from "@/services/apiAuth";
import { useNavigate } from "react-router";
import { useAuth } from "@/context/authContext";
import Cookies from "js-cookie";
import AuthShell from "@/components/auth/AuthShell";
import { AuthInput, AuthButton, SocialButton, AuthAlert } from "@/components/auth/AuthPrimitives";
import { getRoleHomePath } from "@/lib/onboardingState";

const REMEMBER_EMAIL_KEY = "ielts_remembered_email";

const Login = () => {
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || "";
    } catch {
      return "";
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { setUser, setIsAuth } = useAuth();

  const handleGoogleLogin = () => {
    const baseURL = API.defaults.baseURL;
    window.location.href = `${baseURL}/auth/google/login`;
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get("token");
    const userParam = urlParams.get("user");
    const refreshToken = urlParams.get("refreshToken");
    const oauthError = urlParams.get("error");

    if (oauthError) {
      setFormError("Đăng nhập bằng Google thất bại. Vui lòng thử lại.");
      return;
    }

    if (token && userParam) {
      try {
        let user;
        try {
          user = JSON.parse(userParam);
        } catch {
          user = JSON.parse(decodeURIComponent(userParam));
        }
        Cookies.set("accessToken", token);
        Cookies.set("user", JSON.stringify(user));
        if (refreshToken) {
          Cookies.set("refreshToken", refreshToken);
        }
        setUser(user);
        setIsAuth(true);
        navigate(getRoleHomePath(user?.role), { replace: true });
      } catch (err) {
        console.error("Failed to parse Google OAuth callback:", err);
        setFormError("Không thể hoàn tất đăng nhập bằng Google. Vui lòng thử lại.");
      }
    }
  }, [navigate, setIsAuth, setUser]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError("");

    const nextFieldErrors = {};
    if (!email.trim()) nextFieldErrors.email = "Vui lòng nhập email";
    if (!password) nextFieldErrors.password = "Vui lòng nhập mật khẩu";
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      setFormError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }
    setFieldErrors({});

    try {
      setSubmitting(true);
      const res = await loginAPI({ email: email.trim(), password });
      const token = res?.data?.data?.access_token;
      const user = res?.data?.data?.user;

      if (token) {
        try {
          if (rememberMe) {
            localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
          } else {
            localStorage.removeItem(REMEMBER_EMAIL_KEY);
          }
        } catch {
          // ignore storage errors
        }
        Cookies.set("accessToken", token);
        Cookies.set("user", JSON.stringify(user));
        Cookies.set("refreshToken", res?.data?.data?.refresh_token);
        setUser(user);
        setIsAuth(true);
        navigate("/");
      } else {
        setFormError("Đăng nhập thất bại: không nhận được mã xác thực từ máy chủ.");
      }
    } catch (error) {
      console.error("Login failed:", error);
      const serverMsg = error?.response?.data?.message;
      setFormError(
        typeof serverMsg === "string" && serverMsg.trim()
          ? serverMsg
          : "Email hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Bước 1 · Login flow" icon="📘">
      <Motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md mx-auto"
      >
        <div className="space-y-5">
          <div>
            <h1
              className="text-3xl font-black text-[#1e1b4b] mb-1"
              style={{ fontFamily: "Nunito" }}
            >
              Chào mừng quay lại!
            </h1>
            <p className="text-sm text-[#64748b]">
              Đăng nhập để tiếp tục giữ streak 🔥
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            <AuthAlert message={formError} onDismiss={() => setFormError("")} />

            <AuthInput
              label="Email"
              type="email"
              placeholder="you@example.com"
              icon={<Mail className="w-4 h-4 text-[#64748b]" />}
              value={email}
              error={fieldErrors.email}
              onChange={(v) => {
                setEmail(v);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                if (formError) setFormError("");
              }}
            />

            <AuthInput
              label="Mật khẩu"
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              icon={<Lock className="w-4 h-4 text-[#64748b]" />}
              value={password}
              error={fieldErrors.password}
              onChange={(v) => {
                setPassword(v);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                if (formError) setFormError("");
              }}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="pr-4 text-[#64748b] hover:text-[#1e1b4b]"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              }
            />

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="sr-only"
                />
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center text-white text-[10px] transition-colors ${
                    rememberMe
                      ? "bg-[#6366f1]"
                      : "bg-white border-2 border-[#cbd5e1]"
                  }`}
                >
                  {rememberMe ? "✓" : ""}
                </span>
                <span className="font-bold text-[#1e1b4b]">Ghi nhớ email</span>
              </label>
              <button
                type="button"
                onClick={() => navigate("/forgetPassword")}
                className="font-extrabold text-[#6366f1] hover:underline"
              >
                Quên mật khẩu?
              </button>
            </div>

            <AuthButton tone="indigo" size="lg" type="submit" disabled={submitting} className="w-full">
              {submitting ? "Đang đăng nhập..." : "🚀 Đăng nhập"}
            </AuthButton>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-[#e6e6ed]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
                Hoặc
              </span>
              <div className="flex-1 h-px bg-[#e6e6ed]" />
            </div>

            <div className="flex gap-2">
              <SocialButton
                icon={
                  <img
                    src="https://www.svgrepo.com/show/475656/google-color.svg"
                    alt="Google"
                    loading="lazy"
                    className="w-5 h-5"
                  />
                }
                label="Tiếp tục với Google"
                onClick={handleGoogleLogin}
              />
            </div>

            <div className="text-center text-xs text-[#64748b] pt-2">
              Chưa có tài khoản?{" "}
              <button
                type="button"
                onClick={() => navigate("/signup")}
                className="font-extrabold text-[#6366f1] hover:underline"
              >
                Đăng ký miễn phí
              </button>
            </div>
          </form>
        </div>
      </Motion.div>
    </AuthShell>
  );
};

export default Login;
