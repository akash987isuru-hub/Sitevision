import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  ArrowRight,
  ShieldCheck,
  Phone,
  MapPin,
  Factory,
  BadgeCheck,
  Globe,
  X,
  CheckCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import authImgOne from "../assets/auth-img-1.webp";
import authImgTwo from "../assets/auth-img-2.webp";
import { authAPI } from "../services/api";

const initialFormData = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "client",
  phone: "",

  companyName: "",
  businessRegistrationNo: "",
  companyAddress: "",
  websiteLink: "",

  collaboratedSupplierChoice: "",
  collaboratedSupplierName: "",
  collaboratedSupplierLocation: "",

  hasCollaboratedCompany: false,
  collaboratedCompanyEmail: "",
};

const normalizeWebsiteLink = (link = "") => {
  const cleanLink = String(link).trim();

  if (!cleanLink) return "";

  if (cleanLink.startsWith("http://") || cleanLink.startsWith("https://")) {
    return cleanLink;
  }

  return `https://${cleanLink}`;
};

const getUserFromAuthResponse = (response) => {
  return (
    response?.data?.user ||
    response?.data?.data ||
    response?.data ||
    response?.user ||
    response
  );
};

const getTokenFromAuthResponse = (response) => {
  return response?.token || response?.data?.token || "";
};

const getDashboardPathByRole = (role) => {
  const dashboardPaths = {
    admin: "/admin/dashboard",
    client: "/client/dashboard",
    construction_company: "/company/dashboard",
    supplier: "/supplier/dashboard",
    supervisor: "/supervisor/dashboard",
  };

  return dashboardPaths[role] || "/client/dashboard";
};

function Auth() {
  const navigate = useNavigate();

  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password States
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1 = Enter Email, 2 = Enter New Password
  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [forgotStatus, setForgotStatus] = useState({ type: "", message: "" });
  const [isResetting, setIsResetting] = useState(false);

  const isLogin = mode === "login";
  const isConstructionCompany = formData.role === "construction_company";
  const isSupplier = formData.role === "supplier";
  const needsCompanyDetails = isConstructionCompany || isSupplier;

  const hasCollaboratedSupplier =
    isConstructionCompany && formData.collaboratedSupplierChoice === "yes";

  const supplierHasCollaboratedCompany =
    isSupplier && formData.hasCollaboratedCompany;

  const handleRoleChange = (role) => {
    setFormData((prev) => ({
      ...prev,
      role,
      companyName: "",
      businessRegistrationNo: "",
      companyAddress: "",
      websiteLink: "",
      collaboratedSupplierChoice: "",
      collaboratedSupplierName: "",
      collaboratedSupplierLocation: "",
      hasCollaboratedCompany: false,
      collaboratedCompanyEmail: "",
    }));

    setMessage({ type: "", text: "" });
  };

  const updateField = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    setMessage({ type: "", text: "" });
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setShowPassword(false);
    setFormData(initialFormData);
    setMessage({ type: "", text: "" });
  };

  const saveUserSession = (response) => {
    const token = getTokenFromAuthResponse(response);
    const user = getUserFromAuthResponse(response);

    if (!token || !user?.role) {
      throw new Error("Login response is missing token or user role");
    }

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));

    return user;
  };

  const handleLogin = async () => {
    const response = await authAPI.login({
      email: formData.email,
      password: formData.password,
    });

    const loggedInUser = saveUserSession(response);
    const dashboardPath = getDashboardPathByRole(loggedInUser.role);

    navigate(dashboardPath, { replace: true });
  };

  const handleRegister = async () => {
    if (formData.password !== formData.confirmPassword) {
      throw new Error("Password and confirm password do not match");
    }

    if (isConstructionCompany && !formData.collaboratedSupplierChoice) {
      throw new Error(
        "Please select whether your company has collaborated suppliers.",
      );
    }

    if (hasCollaboratedSupplier && !formData.collaboratedSupplierName.trim()) {
      throw new Error("Supplier / hardware company name is required.");
    }

    if (
      supplierHasCollaboratedCompany &&
      !formData.collaboratedCompanyEmail.trim()
    ) {
      throw new Error("Construction company email is required.");
    }

    const registeredEmail = formData.email;

    await authAPI.register({
      fullName: formData.fullName,
      email: formData.email,
      password: formData.password,
      role: formData.role || "client",
      phone: formData.phone,

      companyName: formData.companyName,
      businessRegistrationNo: formData.businessRegistrationNo,
      companyAddress: formData.companyAddress,
      websiteLink: normalizeWebsiteLink(formData.websiteLink),

      hasCollaboratedSupplier,
      collaboratedSupplierName: formData.collaboratedSupplierName,
      collaboratedSupplierLocation: formData.collaboratedSupplierLocation,

      hasCollaboratedCompany: formData.hasCollaboratedCompany,
      collaboratedCompanyEmail: formData.collaboratedCompanyEmail,
    });

    setMode("login");
    setShowPassword(false);

    setFormData({
      ...initialFormData,
      email: registeredEmail,
    });

    setMessage({
      type: "success",
      text: "Account created successfully. Please login to continue.",
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setIsLoading(true);
    setMessage({ type: "", text: "" });

    try {
      if (isLogin) {
        await handleLogin();
      } else {
        await handleRegister();
      }
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Forgot Password Form Submission
  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setForgotStatus({ type: "", message: "" });
    setIsResetting(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          newPassword: newPassword,
          step: forgotStep,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (forgotStep === 1) {
          // Email exists, proceed to set a new password
          setForgotStep(2);
          setForgotStatus({ type: "", message: "" });
        } else {
          // Password successfully changed
          setForgotStatus({
            type: "success",
            message: "Password updated successfully! Please login.",
          });
          setTimeout(() => {
            setShowForgotModal(false);
            setForgotStep(1);
            setForgotEmail("");
            setNewPassword("");
            setForgotStatus({ type: "", message: "" });
            setFormData((prev) => ({ ...prev, password: "" })); // Clear password field for login
          }, 2500);
        }
      } else {
        setForgotStatus({ type: "error", message: data.message });
      }
    } catch (error) {
      setForgotStatus({ type: "error", message: "Failed to connect to server." });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#070A0F] px-4 py-10 text-white">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute left-10 top-10 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="absolute bottom-10 right-10 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-80px)] max-w-6xl items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="grid w-full overflow-hidden rounded-[2rem] border border-slate-800 bg-slate-950/80 shadow-2xl shadow-black/40 backdrop-blur-xl lg:grid-cols-[0.95fr_1.05fr]"
        >
          <section className="bg-slate-100 px-6 py-8 text-slate-950 sm:px-10 lg:px-14">
            <Link to="/" className="mb-8 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-950 text-amber-400">
                <Building2 size={23} />
              </div>

              <div>
                <h1 className="text-xl font-extrabold">
                  Site<span className="text-amber-500">Vision</span>
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  Construction Management System
                </p>
              </div>
            </Link>

            <div className="mb-6">
              <h2 className="text-3xl font-extrabold">
                {isLogin ? "Welcome Back!" : "Create Account"}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {isLogin
                  ? "Sign in to continue managing your construction projects."
                  : "Client is the default role. Select another role if needed."}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-full border border-slate-300 bg-white p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  isLogin
                    ? "bg-amber-500 text-black shadow"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>

              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                  !isLogin
                    ? "bg-amber-500 text-black shadow"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Sign Up
              </button>
            </div>

            {message.text && (
              <div
                className={`mb-4 rounded-xl border px-4 py-3 text-sm font-semibold ${
                  message.type === "error"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                }`}
              >
                {message.text}
              </div>
            )}

            <form className="space-y-3" onSubmit={handleSubmit}>
              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full Name
                  </label>

                  <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                    <User size={18} className="text-slate-400" />

                    <input
                      type="text"
                      value={formData.fullName}
                      onChange={(event) =>
                        updateField("fullName", event.target.value)
                      }
                      placeholder="Enter your full name"
                      className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                      required={!isLogin}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email Address
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                  <Mail size={18} className="text-slate-400" />

                  <input
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="Enter your email"
                    className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                    required
                  />
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Select Role
                  </label>

                  <select
                    value={formData.role}
                    onChange={(event) => handleRoleChange(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
                  >
                    <option value="client">Client - Default</option>
                    <option value="construction_company">
                      Construction Company
                    </option>
                    <option value="supplier">Supplier / Hardware Store</option>
                  </select>
                </div>
              )}

              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Phone Number
                  </label>

                  <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                    <Phone size={18} className="text-slate-400" />

                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(event) =>
                        updateField("phone", event.target.value)
                      }
                      placeholder="Enter your phone number"
                      className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                      required={!isLogin}
                    />
                  </div>
                </div>
              )}

              {!isLogin && needsCompanyDetails && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.25 }}
                  className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/60 p-4"
                >
                  <p className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
                    <BadgeCheck size={17} className="text-amber-600" />
                    Extra details for selected role
                  </p>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {isSupplier
                        ? "Supplier / Hardware Company Name"
                        : "Construction Company Name"}
                    </label>

                    <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                      <Factory size={18} className="text-slate-400" />

                      <input
                        type="text"
                        value={formData.companyName}
                        onChange={(event) =>
                          updateField("companyName", event.target.value)
                        }
                        placeholder={
                          isSupplier
                            ? "Enter supplier / hardware company name"
                            : "Enter construction company name"
                        }
                        className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                        required={needsCompanyDetails}
                      />
                    </div>
                  </div>

                  {isConstructionCompany && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Business Registration Number
                      </label>

                      <input
                        type="text"
                        value={formData.businessRegistrationNo}
                        onChange={(event) =>
                          updateField(
                            "businessRegistrationNo",
                            event.target.value,
                          )
                        }
                        placeholder="Example: BR-123456"
                        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
                        required={isConstructionCompany}
                      />
                    </div>
                  )}

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      {isSupplier
                        ? "Supplier / Hardware Location"
                        : "Company Address"}
                    </label>

                    <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                      <MapPin size={18} className="text-slate-400" />

                      <input
                        type="text"
                        value={formData.companyAddress}
                        onChange={(event) =>
                          updateField("companyAddress", event.target.value)
                        }
                        placeholder={
                          isSupplier
                            ? "Enter supplier / hardware location (optional)"
                            : "Enter company address"
                        }
                        className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                      />
                    </div>

                    {isSupplier && (
                      <p className="mt-1 text-xs text-slate-500">
                        Optional. This location helps construction companies
                        find your hardware store.
                      </p>
                    )}
                  </div>

                  {isConstructionCompany && (
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Website Link
                      </label>

                      <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                        <Globe size={18} className="text-slate-400" />

                        <input
                          type="text"
                          value={formData.websiteLink}
                          onChange={(event) =>
                            updateField("websiteLink", event.target.value)
                          }
                          placeholder="Example: maga.lk or https://www.company.lk"
                          className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                        />
                      </div>

                      <p className="mt-1 text-xs text-slate-500">
                        Optional. You can type maga.lk, www.company.lk, or full
                        https link.
                      </p>
                    </div>
                  )}

                  {isConstructionCompany && (
                    <div className="rounded-2xl border border-slate-200 bg-white/70 p-3">
                      <label className="mb-3 block text-sm font-extrabold text-slate-800">
                        Collaborated suppliers
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateField("collaboratedSupplierChoice", "yes")
                          }
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-extrabold transition ${
                            formData.collaboratedSupplierChoice === "yes"
                              ? "border-amber-500 bg-amber-500 text-black"
                              : "border-slate-300 bg-white text-slate-700 hover:border-amber-500"
                          }`}
                        >
                          Have collaborated supplier
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            updateField("collaboratedSupplierChoice", "no");
                            updateField("collaboratedSupplierName", "");
                            updateField("collaboratedSupplierLocation", "");
                          }}
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-extrabold transition ${
                            formData.collaboratedSupplierChoice === "no"
                              ? "border-amber-500 bg-amber-500 text-black"
                              : "border-slate-300 bg-white text-slate-700 hover:border-amber-500"
                          }`}
                        >
                          Don’t have collaborated supplier
                        </button>
                      </div>

                      {!formData.collaboratedSupplierChoice && (
                        <p className="mt-2 text-xs font-semibold text-amber-700">
                          Please choose one option before creating a
                          construction company account.
                        </p>
                      )}

                      {formData.collaboratedSupplierChoice === "no" && (
                        <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600">
                          No problem. You can continue with the default company
                          details and add suppliers later.
                        </p>
                      )}

                      {hasCollaboratedSupplier && (
                        <div className="mt-4 space-y-3">
                          <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                              Supplier / Hardware Company Name
                            </label>

                            <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                              <Factory size={18} className="text-slate-400" />

                              <input
                                type="text"
                                value={formData.collaboratedSupplierName}
                                onChange={(event) =>
                                  updateField(
                                    "collaboratedSupplierName",
                                    event.target.value,
                                  )
                                }
                                placeholder="Enter supplier / hardware company name"
                                className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                                required={hasCollaboratedSupplier}
                              />
                            </div>
                          </div>

                          <div>
                            <label className="mb-2 block text-sm font-semibold text-slate-700">
                              Supplier / Hardware Location
                            </label>

                            <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                              <MapPin size={18} className="text-slate-400" />

                              <input
                                type="text"
                                value={formData.collaboratedSupplierLocation}
                                onChange={(event) =>
                                  updateField(
                                    "collaboratedSupplierLocation",
                                    event.target.value,
                                  )
                                }
                                placeholder="Enter location (optional)"
                                className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {isSupplier && (
                    <div className="rounded-2xl border border-slate-200 bg-white/70 p-3">
                      <label className="mb-3 block text-sm font-extrabold text-slate-800">
                        Collaborated construction company
                      </label>

                      <p className="mb-3 text-xs leading-5 text-slate-600">
                        If this hardware store already works with a registered
                        construction company, enter that construction company
                        email. If not, select No and register normally.
                      </p>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            updateField("hasCollaboratedCompany", false);
                            updateField("collaboratedCompanyEmail", "");
                          }}
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-extrabold transition ${
                            !formData.hasCollaboratedCompany
                              ? "border-amber-500 bg-amber-500 text-black"
                              : "border-slate-300 bg-white text-slate-700 hover:border-amber-500"
                          }`}
                        >
                          No collaborated company
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            updateField("hasCollaboratedCompany", true)
                          }
                          className={`rounded-xl border px-4 py-3 text-left text-sm font-extrabold transition ${
                            formData.hasCollaboratedCompany
                              ? "border-amber-500 bg-amber-500 text-black"
                              : "border-slate-300 bg-white text-slate-700 hover:border-amber-500"
                          }`}
                        >
                          I have collaborated company
                        </button>
                      </div>

                      {!formData.hasCollaboratedCompany && (
                        <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600">
                          You can register as a normal supplier. Construction
                          companies can collaborate with you later.
                        </p>
                      )}

                      {formData.hasCollaboratedCompany && (
                        <div className="mt-4">
                          <label className="mb-2 block text-sm font-semibold text-slate-700">
                            Construction Company Email
                          </label>

                          <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                            <Mail size={18} className="text-slate-400" />

                            <input
                              type="email"
                              value={formData.collaboratedCompanyEmail}
                              onChange={(event) =>
                                updateField(
                                  "collaboratedCompanyEmail",
                                  event.target.value,
                                )
                              }
                              placeholder="Enter construction company email"
                              className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                              required={supplierHasCollaboratedCompany}
                            />
                          </div>

                          <p className="mt-2 text-xs text-slate-500">
                            Example: enter the registered email of Kandurata
                            builders. The supplier will still login using their
                            own email and password.
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                  <Lock size={18} className="text-slate-400" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(event) =>
                      updateField("password", event.target.value)
                    }
                    placeholder="Enter your password"
                    className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                    minLength={6}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-slate-400 hover:text-slate-800"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Confirm Password
                  </label>

                  <div className="flex items-center rounded-xl border border-slate-300 bg-white px-4 focus-within:border-amber-500">
                    <Lock size={18} className="text-slate-400" />

                    <input
                      type="password"
                      value={formData.confirmPassword}
                      onChange={(event) =>
                        updateField("confirmPassword", event.target.value)
                      }
                      placeholder="Confirm your password"
                      className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                      minLength={6}
                      required={!isLogin}
                    />
                  </div>
                </div>
              )}

              {/* Forgot Password Link - Only visible when logging in */}
              {isLogin && (
                <div className="flex justify-end pt-1 pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotModal(true);
                      setForgotStep(1);
                      setForgotStatus({ type: "", message: "" });
                    }}
                    className="text-sm font-extrabold text-amber-500 hover:text-amber-600 transition"
                  >
                    Forgot Password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading
                  ? "Please wait..."
                  : isLogin
                    ? "Login"
                    : "Create Account"}

                {!isLoading && (
                  <ArrowRight
                    size={18}
                    className="transition group-hover:translate-x-1"
                  />
                )}
              </button>
            </form>
          </section>

          <section className="relative hidden min-h-[720px] overflow-hidden bg-[#071019] lg:block">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.35),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.35),transparent_40%)]" />
            <div className="absolute -right-24 top-20 h-[520px] w-[520px] rounded-full bg-blue-500/20 blur-3xl" />
            <div className="absolute -bottom-24 left-10 h-[420px] w-[420px] rounded-full bg-amber-500/20 blur-3xl" />

            <div className="absolute inset-0 z-10">
              <motion.div
                initial={{ opacity: 0, x: -50, rotate: -8 }}
                animate={{ opacity: 1, x: 0, rotate: -6, y: [0, -12, 0] }}
                transition={{
                  opacity: { duration: 0.8 },
                  x: { duration: 0.8 },
                  rotate: { duration: 0.8 },
                  y: {
                    duration: 5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }}
                whileHover={{ scale: 1.04, rotate: -2 }}
                className="absolute left-16 top-20 h-[340px] w-[225px] overflow-hidden rounded-[2rem] border border-white/20 bg-white/10 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl"
              >
                <img
                  src={authImgOne}
                  alt="Construction planning team"
                  className="h-full w-full rounded-[1.5rem] object-cover"
                />

                <div className="absolute inset-2 rounded-[1.5rem] bg-gradient-to-t from-black/50 via-transparent to-amber-500/10" />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 50, rotate: 8 }}
                animate={{ opacity: 1, x: 0, rotate: 6, y: [0, 14, 0] }}
                transition={{
                  opacity: { duration: 0.8, delay: 0.2 },
                  x: { duration: 0.8, delay: 0.2 },
                  rotate: { duration: 0.8, delay: 0.2 },
                  y: {
                    duration: 5.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }}
                whileHover={{ scale: 1.04, rotate: 2 }}
                className="absolute right-16 top-28 h-[340px] w-[225px] overflow-hidden rounded-[2rem] border border-white/20 bg-white/10 p-2 shadow-2xl shadow-black/40 backdrop-blur-xl"
              >
                <img
                  src={authImgTwo}
                  alt="Construction workers"
                  className="h-full w-full rounded-[1.5rem] object-cover"
                />

                <div className="absolute inset-2 rounded-[1.5rem] bg-gradient-to-t from-black/55 via-transparent to-blue-500/10" />
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="absolute bottom-24 left-10 right-10 z-30 rounded-2xl border border-white/10 bg-white/10 p-6 backdrop-blur-xl"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-black">
                <ShieldCheck size={24} />
              </div>

              <h3 className="text-2xl font-extrabold">
                Manage every construction process in one place.
              </h3>

              <p className="mt-3 max-w-md text-sm leading-6 text-slate-300">
                Track projects, suppliers, clients, workers, materials,
                milestones, and reports with a modern role-based dashboard.
              </p>
            </motion.div>
          </section>
        </motion.div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] border border-slate-800 bg-[#0F172A] p-8 shadow-2xl">
            <div className="mb-6 flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-black text-white">Reset Password</h2>
                <p className="mt-2 text-sm text-slate-400">
                  {forgotStep === 1 ? "Enter your registered email address." : "Create a new strong password."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="rounded-xl border border-slate-700 p-2 text-slate-400 hover:border-red-500 hover:text-red-400 transition"
              >
                <X size={20} />
              </button>
            </div>

            {forgotStatus.message && (
              <div className={`mb-5 rounded-xl p-4 text-sm font-bold ${
                forgotStatus.type === "success" 
                  ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-400" 
                  : "border border-red-500/30 bg-red-500/10 text-red-400"
              }`}>
                {forgotStatus.message}
              </div>
            )}

            <form onSubmit={handlePasswordReset} className="space-y-5">
              {forgotStep === 1 ? (
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-300">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Enter your email"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-4 text-white outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="mb-2 block text-sm font-bold text-slate-300">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input
                      type="password"
                      required
                      minLength="6"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-4 text-white outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isResetting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3.5 font-extrabold text-black transition hover:bg-amber-400 disabled:opacity-50"
              >
                {isResetting ? "Processing..." : forgotStep === 1 ? (
                  <>Verify Email <ArrowRight size={18} /></>
                ) : (
                  <>Save New Password <CheckCircle size={18} /></>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}

export default Auth;