// SITEVISION CLIENT DASHBOARD - LIVE SUPPLIER DELIVERY + VERIFICATION UPDATES 2026-08-19
import { useEffect, useMemo, useState } from "react";
import {
  projectRequestAPI,
  messageAPI,
  paymentAPI,
  supplierAPI,
} from "../services/api";
import {
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  FileText,
  Hammer,
  Home,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  Menu,
  MapPin,
  MessageSquareText,
  PackageCheck,
  Paperclip,
  Plus,
  ReceiptText,
  RefreshCcw,
  Search,
  Send,
  Star,
  Trash2,
  WalletCards,
  X,
  AlertCircle,
  CheckCircle,
  Clock,
} from "lucide-react";

const weatherCodes = {
  0: "Clear Sky",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Fog",
  51: "Light Drizzle",
  53: "Drizzle",
  55: "Heavy Drizzle",
  61: "Light Rain",
  63: "Rain",
  65: "Heavy Rain",
  80: "Rain Showers",
  81: "Rain Showers",
  82: "Heavy Showers",
  95: "Thunderstorm",
};

const moduleInfo = {
  dashboard: [
    "Client Dashboard",
    "Track your project requests, active projects, payments, messages, and documents.",
  ],
  companies: [
    "Find Companies",
    "Search registered construction companies and send your project requests.",
  ],
  requests: [
    "My Requests",
    "Track pending, accepted, and rejected construction project requests.",
  ],
  projects: [
    "Active Projects",
    "View accepted projects, progress, milestones, and company details.",
  ],
  payments: [
    "Payments",
    "View project-wise pending payments and complete secure project payments.",
  ],
  documents: [
    "Documents",
    "View agreements, quotations, receipts, and project reports.",
  ],
  deliveries: [
    "Material Deliveries",
    "Track supplier delivery progress and supervisor verification for your projects.",
  ],
  issues: [
    "Support & Issues",
    "Report platform problems to the Administrator and track their resolution status.",
  ],
};

const getArrayData = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

function getStoredUser() {
  const possibleKeys = [
    "sitevision_user",
    "siteVisionUser",
    "user",
    "authUser",
    "currentUser",
  ];

  for (const key of possibleKeys) {
    try {
      const storedValue = localStorage.getItem(key);
      if (!storedValue) continue;

      const parsedValue = JSON.parse(storedValue);
      return (
        parsedValue?.user ||
        parsedValue?.data?.user ||
        parsedValue?.data ||
        parsedValue
      );
    } catch {
      continue;
    }
  }

  return null;
}

function getLoggedInUserName() {
  const user = getStoredUser();

  return (
    user?.fullName ||
    user?.full_name ||
    user?.name ||
    user?.username ||
    "Client"
  );
}

function getTodayLabel(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatRequestStatus(status, quotationStatus = "") {
  const quote = String(quotationStatus || "")
    .trim()
    .toLowerCase();

  if (quote === "sent") return "Quotation Sent";
  if (quote === "accepted") return "Quotation Accepted";
  if (quote === "rejected") return "Quotation Rejected";

  if (!status) return "Pending Review";

  const normalized = String(status).trim().toLowerCase();

  const labels = {
    pending: "Pending Review",
    confirmed: "Site Visit / Discussion",
    in_discussion: "Site Visit / Discussion",
    quotation_preparing: "Quotation Preparing",
    quotation_sent: "Quotation Sent",
    quotation_rejected: "Quotation Rejected",
    project_accepted: "Project Accepted",
    accepted: "Accepted",
    rejected: "Rejected",
  };

  return (
    labels[normalized] ||
    normalized
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

function isChatAllowed(status) {
  const rawStatus = String(status || "")
    .trim()
    .toLowerCase();

  const formattedStatus = String(formatRequestStatus(status) || "")
    .trim()
    .toLowerCase();

  const allowedStatuses = new Set([
    "pending",
    "pending review",
    "confirmed",
    "in_discussion",
    "site visit / discussion",
    "quotation_preparing",
    "quotation preparing",
    "quotation_sent",
    "quotation sent",
    "quotation_accepted",
    "quotation accepted",
    "project_accepted",
    "project accepted",
    "accepted",
    "active",
  ]);

  return allowedStatuses.has(rawStatus) || allowedStatuses.has(formattedStatus);
}

function getNumericBudget(value) {
  return Number(String(value || 0).replace(/[^\d.]/g, "")) || 0;
}

function formatCompactCurrency(value) {
  const amount = Number(value || 0);
  const absoluteAmount = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";

  const cleanDecimal = (number) =>
    number
      .toFixed(number >= 10 ? 1 : 2)
      .replace(/\.0$/, "")
      .replace(/\.00$/, "");

  if (absoluteAmount >= 1000000000) {
    return `${sign}LKR ${cleanDecimal(absoluteAmount / 1000000000)}B`;
  }

  if (absoluteAmount >= 1000000) {
    return `${sign}LKR ${cleanDecimal(absoluteAmount / 1000000)}M`;
  }

  if (absoluteAmount >= 1000) {
    return `${sign}LKR ${cleanDecimal(absoluteAmount / 1000)}K`;
  }

  return `${sign}LKR ${absoluteAmount.toLocaleString()}`;
}

function formatFullCurrency(value) {
  return `LKR ${Number(value || 0).toLocaleString()}`;
}

function getCardDigits(value) {
  return String(value || "")
    .replace(/\D/g, "")
    .slice(0, 16);
}

function formatCardNumber(value) {
  return getCardDigits(value)
    .replace(/(.{4})/g, "$1 ")
    .trim();
}

function formatExpiryDate(value) {
  const digits = String(value || "")
    .replace(/\D/g, "")
    .slice(0, 4);

  if (digits.length <= 2) return digits;

  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function isValidFutureExpiry(value) {
  const [monthText, yearText] = String(value || "").split("/");

  if (!monthText || !yearText || yearText.length !== 2) return false;

  const month = Number(monthText);
  const year = Number(`20${yearText}`);

  if (!month || month < 1 || month > 12) return false;

  const today = new Date();
  const expiryDate = new Date(year, month, 0, 23, 59, 59);

  return expiryDate >= new Date(today.getFullYear(), today.getMonth(), 1);
}

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        dataUrl: reader.result,
      });
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const getMessageArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.messages)) return response.data.messages;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.messages)) return response.messages;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const getMessageSenderRole = (message) =>
  String(message?.senderRole || message?.sender_role || message?.role || "")
    .trim()
    .toLowerCase();

const getMessageBody = (message) =>
  message?.message || message?.body || message?.text || "";

function ClientDashboard() {
  const userName = getLoggedInUserName();

  const [activeModule, setActiveModule] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [companyLoadError, setCompanyLoadError] = useState("");
  const [projectRequests, setProjectRequests] = useState([]);
  const [clientProjects, setClientProjects] = useState([]);
  const [requestError, setRequestError] = useState("");
  const [isLoadingRequests, setIsLoadingRequests] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [companySearchTerm, setCompanySearchTerm] = useState("");

  const [selectedCompany, setSelectedCompany] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedPaymentProject, setSelectedPaymentProject] = useState(null);
  const [selectedBudgetReportId, setSelectedBudgetReportId] = useState(null);
  const [selectedChatRequest, setSelectedChatRequest] = useState(null);
  const [selectedChatCompany, setSelectedChatCompany] = useState(null);
  const [reviewModalCompany, setReviewModalCompany] = useState(null);
  const [companyReviews, setCompanyReviews] = useState([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  const openCompanyReviews = async (company) => {
    setReviewModalCompany(company);
    setIsLoadingReviews(true);
    try {
      const token = localStorage.getItem("token") || localStorage.getItem("sitevision_token");
     const res = await fetch(`http://localhost:5000/api/project-requests/companies/${company.id}/reviews`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setCompanyReviews(data.data || []);
      } else {
        setCompanyReviews([]);
      }
    } catch (err) {
      console.error(err);
      setCompanyReviews([]);
    } finally {
      setIsLoadingReviews(false);
    }
  };
  const [requestMessages, setRequestMessages] = useState([]);
  const [messageError, setMessageError] = useState("");
  const [chatMessage, setChatMessage] = useState("");
  const [chatImages, setChatImages] = useState([]);
  const [messageInbox, setMessageInbox] = useState({});
  const [unreadMessageIds, setUnreadMessageIds] = useState([]);
  const [clientMaterialReports, setClientMaterialReports] = useState([]);
  const [supplierDeliveries, setSupplierDeliveries] = useState([]);
  const [materialShortageDeliveries, setMaterialShortageDeliveries] = useState([]);
  const [supplierDeliveryError, setSupplierDeliveryError] = useState("");
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentForm, setPaymentForm] = useState({ 
    cardHolder: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    amount: "",
    percentage: "100",
  });

  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentProjectSummaries, setPaymentProjectSummaries] = useState([]);

  const [projectForm, setProjectForm] = useState({
    title: "",
    location: "",
    type: "",
    siteSize: "",
    numberOfFloors: "",
    startDate: "",
    description: "",
    specialRequirements: "",
    photos: [],
  });

  const loadCompanies = async () => {
    try {
      const response = await projectRequestAPI.getCompanies();

      const formattedCompanies = (response.data || []).map((company) => ({
        id: company.id,
        name:
          company.companyName ||
          company.company_name ||
          company.fullName ||
          company.full_name,
        address:
          company.companyAddress ||
          company.company_address ||
          "Address not available",
        registrationNo: company.businessRegistrationNo || company.business_registration_no || "N/A",
        rating: Number(company.avgRating || 0),           // 👈 Real rating
        reviewCount: Number(company.reviewCount || 0),    // 👈 Total reviews count
        specialization: "Construction Services",
        description:
          company.companyDescription ||
          company.company_description ||
          "Registered construction company available for client project requests.",
        website:
          company.websiteLink ||
          company.website_link ||
          company.companyWebsite ||
          company.company_website ||
          "",
        projects: company.projects || 0,
      }));

      setCompanies(formattedCompanies);
      setCompanyLoadError("");
    } catch (error) {
      setCompanies([]);
      setCompanyLoadError(
        error.message ||
          "Failed to load registered companies from the database. Please check the backend connection.",
      );
    }
  };

  const formatClientRequest = (request) => ({
    id: request.id,
    companyId: request.companyId || request.company_id,
    companyName:
      request.registeredCompanyName ||
      request.companyName ||
      request.company_name ||
      "Construction Company",

    title: request.title,
    location: request.location || "Not specified",

    type:
      request.projectType ||
      request.project_type ||
      request.type ||
      "Project Request",

    siteSize: request.siteSize || request.site_size || "Not specified",

    numberOfFloors:
      request.numberOfFloors || request.number_of_floors || "Not specified",

    startDate:
      request.expectedStartDate ||
      request.expected_start_date ||
      "Not specified",

    description: request.description || "",
    specialRequirements:
      request.specialRequirements || request.special_requirements || "",

    photos: request.images || request.photos || [],

    approvalId: request.approvalId || request.approval_id || null,
    projectId: request.projectId || request.project_id || null,

    visitStatus: request.visitStatus || request.visit_status || "",

    quotationId: request.quotationId || request.quotation_id || null,

    quotationTitle:
      request.quotationTitle || request.quotation_title || "Project Quotation",

    quotationStatus: request.quotationStatus || request.quotation_status || "",

    materialCost: Number(request.materialCost || request.material_cost || 0),
    laborCost: Number(request.laborCost || request.labor_cost || 0),
    transportCost: Number(request.transportCost || request.transport_cost || 0),
    otherCost: Number(request.otherCost || request.other_cost || 0),

    quotationTotal: Number(
      request.quotationTotal ||
        request.quotation_total ||
        request.totalAmount ||
        request.total_amount ||
        0,
    ),

    quotationNote: request.quotationNote || request.quotation_note || "",

    status: formatRequestStatus(
      request.status,
      request.quotationStatus || request.quotation_status,
    ),

    createdAt:
      request.createdAt || request.created_at
        ? new Date(request.createdAt || request.created_at).toLocaleDateString()
        : "Not available",
  });

  const formatClientProject = (project) => {
    const budget = getNumericBudget(project.budget || project.totalBudget);

    return {
      id: project.id,
      requestId: project.requestId || project.request_id,
      approvalId: project.approvalId || project.approval_id,
      projectName: project.name || project.title || project.projectName,
      companyId: project.companyId || project.company_id,
      companyName:
        project.companyName ||
        project.company_name ||
        project.registeredCompanyName ||
        "Construction Company",
      location: project.location || "Not specified",
      projectType: "Project",
      description: project.description || "",
      status: formatRequestStatus(project.status || "active"),
      currentStage:
        project.stage ||
        project.currentStage ||
        project.current_stage ||
        "Planning",
      progress: Number(project.progress || project.progress_percentage || 0),
      startDate: project.startDate || project.start_date || "Not specified",
      expectedEndDate:
        project.expectedEndDate ||
        project.expected_end_date ||
        "Not scheduled yet",
      budget,
      paidAmount: Number(project.paidAmount || project.paid_amount || 0),
      pendingAmount: Math.max(
        0,
        budget - Number(project.paidAmount || project.paid_amount || 0),
      ),
      suggested_project_stages: project.suggested_project_stages || "[]",
      latest_progress_payload: project.latest_progress_payload || null,
      milestones: [
        {
          title: "Project Accepted",
          status: "completed",
          description: "Construction company accepted this project.",
        },
        {
          title: project.stage || project.currentStage || "Planning",
          status: "active",
          description: "Current project stage from database.",
        },
        {
          title: "Site Work",
          status: "pending",
          description: "Progress updates will appear as the project continues.",
        },
      ],
    };
  };

  const loadClientRequests = async () => {
    try {
      setIsLoadingRequests(true);
      setRequestError("");

      const response = await projectRequestAPI.getClientRequests();
      const formattedRequests = (response.data || []).map(formatClientRequest);

      setProjectRequests(formattedRequests);
    } catch (error) {
      setProjectRequests([]);
      setRequestError(
        error.message ||
          "Backend request load failed. Please check API connection.",
      );
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const loadClientMaterialReports = async () => {
    try {
      const response = await supplierAPI.getClientMaterialReports();

      const reports = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.items)
          ? response.data.items
          : Array.isArray(response)
            ? response
            : [];

      setClientMaterialReports(reports);
    } catch (error) {
      setClientMaterialReports([]);
      console.error("Failed to load client material reports:", error);
    }
  };

  const loadClientSupplierDeliveries = async () => {
    try {
      if (typeof supplierAPI.getClientFinalOrders !== "function") {
        setSupplierDeliveries([]);
        setSupplierDeliveryError(
          "supplierAPI.getClientFinalOrders is not connected.",
        );
        return;
      }

      const [response, shortageResponse, notificationResponse] = await Promise.all([
        supplierAPI.getClientFinalOrders(),
        typeof supplierAPI.getClientMaterialShortages === "function"
          ? supplierAPI.getClientMaterialShortages().catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
        typeof supplierAPI.getUserNotifications === "function"
          ? supplierAPI.getUserNotifications().catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      const orders = getArrayData(response);

      setSupplierDeliveries(orders);
      setMaterialShortageDeliveries(getArrayData(shortageResponse));
      setSystemNotifications(getArrayData(notificationResponse));
      setSupplierDeliveryError("");
    } catch (error) {
      setSupplierDeliveryError(
        error.message || "Failed to load material delivery tracking.",
      );
    }
  };

  const loadClientProjects = async () => {
    try {
      if (typeof projectRequestAPI.getClientProjects !== "function") {
        setClientProjects([]);
        return;
      }

      const response = await projectRequestAPI.getClientProjects();
      setClientProjects((response.data || []).map(formatClientProject));
    } catch {
      setClientProjects([]);
    }
  };

  const loadClientPayments = async () => {
    try {
      if (typeof paymentAPI?.getClientPayments !== "function") {
        setPaymentHistory([]);
        setPaymentProjectSummaries([]);
        return;
      }

      const response = await paymentAPI.getClientPayments();
      const data = response?.data || {};

      setPaymentHistory(data.payments || []);
      setPaymentProjectSummaries(data.projects || []);
    } catch {
      setPaymentHistory([]);
      setPaymentProjectSummaries([]);
    }
  };

  useEffect(() => {
    loadCompanies();
    loadClientRequests();
    loadClientProjects();
    loadClientPayments();
    loadClientMaterialReports();
    loadClientSupplierDeliveries();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadClientSupplierDeliveries();
      loadClientProjects();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const activeProjects = useMemo(() => {
    const summaryMap = new Map();

    paymentProjectSummaries.forEach((summary) => {
      [
        summary.projectId,
        summary.project_id,
        summary.requestId,
        summary.request_id,
        summary.projectKey,
      ]
        .filter((key) => key !== undefined && key !== null)
        .forEach((key) => summaryMap.set(String(key), summary));
    });

    const baseProjects =
      clientProjects.length > 0
        ? clientProjects
        : projectRequests
            .filter(
              (request) =>
                request.status === "Accepted" ||
                request.status === "Project Accepted",
            )
            .map((request) => {
              const budget = getNumericBudget(request.budget);

              return {
                id: request.projectId || request.id,
                requestId: request.id,
                approvalId: request.approvalId,
                projectName: request.title,
                companyId: request.companyId,
                companyName: request.companyName,
                location: request.location,
                projectType: request.type,
                description: request.description,
                status: "Active",
                currentStage: "Project Accepted",
                progress: 15,
                startDate: request.startDate,
                expectedEndDate: "Not scheduled yet",
                budget,
                paidAmount: 0,
                pendingAmount: budget,
                milestones: [
                  {
                    title: "Project Accepted",
                    status: "completed",
                    description: "Construction company accepted your project.",
                  },
                  {
                    title: "Planning",
                    status: "active",
                    description:
                      "Project planning and discussion are in progress.",
                  },
                  {
                    title: "Site Work",
                    status: "pending",
                    description: "Construction progress and milestone updates.",
                  },
                ],
              };
            });

    return baseProjects.map((project) => {
      const summary =
        summaryMap.get(String(project.id)) ||
        summaryMap.get(String(project.requestId)) ||
        summaryMap.get(String(project.projectId));

      if (!summary) return project;

      return {
        ...project,
        paidAmount: Number(summary.paidAmount || summary.paid_amount || 0),
        pendingAmount: Number(
          summary.pendingAmount || summary.pending_amount || 0,
        ),
      };
    });
  }, [projectRequests, clientProjects, paymentProjectSummaries]);

  const pendingRequests = useMemo(
    () => projectRequests.filter((request) => request.status === "Pending"),
    [projectRequests],
  );

  const totalPendingPayments = activeProjects.reduce(
    (total, project) => total + Number(project.pendingAmount || 0),
    0,
  );

  const messageThreads = useMemo(() => {
    const threadMap = new Map();

    projectRequests.forEach((request) => {
      if (!isChatAllowed(request.status)) return;

      const requestId = request.requestId || request.id;
      if (!requestId) return;

      threadMap.set(String(requestId), {
        ...request,
        id: requestId,
        requestId,
        title: request.title || request.projectName || "Project Chat",
        companyName: request.companyName || "Construction Company",
        status: request.status,
      });
    });

    activeProjects.forEach((project) => {
      const requestId = project.requestId || project.id;
      if (!requestId) return;

      threadMap.set(String(requestId), {
        id: requestId,
        requestId,
        projectId: project.id,
        approvalId: project.approvalId,
        companyId: project.companyId,
        companyName: project.companyName || "Construction Company",
        title: project.projectName || project.title || "Project Chat",
        location: project.location || "Not specified",
        status: "Project Accepted",
        budget:
          typeof project.budget === "number"
            ? `LKR ${project.budget.toLocaleString()}`
            : project.budget || "Not specified",
      });
    });

    return Array.from(threadMap.values());
  }, [projectRequests, activeProjects]);

  const messageSeenStorageKey = useMemo(() => {
    const storedUser = getStoredUser();
    const identity =
      storedUser?.id ||
      storedUser?.email ||
      storedUser?.full_name ||
      storedUser?.fullName ||
      userName;

    return `sitevision_client_seen_messages_${identity}`;
  }, [userName]);

  const getMessageIdentity = (requestId, message) => {
    const rawId =
      message?.id ||
      message?.messageId ||
      message?.message_id ||
      message?.createdAt ||
      message?.created_at ||
      `${message?.senderName || message?.sender_name || "sender"}-${
        message?.message || "message"
      }`;

    return `${requestId}:${rawId}`;
  };

  const getStoredSeenMessages = () => {
    try {
      const raw = localStorage.getItem(messageSeenStorageKey);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const saveSeenMessages = (ids) => {
    const uniqueIds = Array.from(new Set(ids));
    localStorage.setItem(messageSeenStorageKey, JSON.stringify(uniqueIds));
  };

  const refreshMessageInbox = async () => {
    if (messageThreads.length === 0) {
      setMessageInbox({});
      setUnreadMessageIds([]);
      return;
    }

    try {
      const results = await Promise.all(
        messageThreads.map(async (thread) => {
          const requestId = thread.requestId || thread.id;
          if (!requestId) return null;

          try {
            const response = await messageAPI.getRequestMessages(requestId);
            return {
              requestId: String(requestId),
              messages: getMessageArray(response),
            };
          } catch {
            return { requestId: String(requestId), messages: [] };
          }
        }),
      );

      const nextInbox = {};
      const incomingIds = [];

      results.filter(Boolean).forEach(({ requestId, messages }) => {
        nextInbox[requestId] = messages;

        messages.forEach((message) => {
          const senderRole = getMessageSenderRole(message);

          if (senderRole && senderRole !== "client") {
            incomingIds.push(getMessageIdentity(requestId, message));
          }
        });
      });

      setMessageInbox(nextInbox);

      const storedSeen = getStoredSeenMessages() || [];
      const seenSet = new Set(storedSeen);

      setUnreadMessageIds(incomingIds.filter((id) => !seenSet.has(id)));
    } catch (error) {
      console.error("Failed to refresh message notifications:", error);
    }
  };

  const markThreadMessagesSeen = (requestId, suppliedMessages = null) => {
    const key = String(requestId || "");
    if (!key) return;

    const threadMessages = Array.isArray(suppliedMessages)
      ? suppliedMessages
      : messageInbox[key] || [];

    const incomingIds = threadMessages
      .filter((message) => {
        const senderRole = getMessageSenderRole(message);
        return senderRole && senderRole !== "client";
      })
      .map((message) => getMessageIdentity(key, message));

    const seen = getStoredSeenMessages() || [];
    saveSeenMessages([...seen, ...incomingIds]);
    setUnreadMessageIds((current) =>
      current.filter((id) => !incomingIds.includes(id)),
    );
  };

  const unreadCountForThread = (requestId) => {
    const prefix = `${String(requestId || "")}:`;
    return unreadMessageIds.filter((id) => id.startsWith(prefix)).length;
  };

  const unreadMessageCount = unreadMessageIds.length;

  useEffect(() => {
    refreshMessageInbox();

    const timer = window.setInterval(() => {
      refreshMessageInbox();
    }, 5000);

    return () => window.clearInterval(timer);
  }, [messageThreads, messageSeenStorageKey]);

  useEffect(() => {
    const requestId = selectedChatRequest?.id;

    if (activeModal !== "chat" || !requestId) {
      return undefined;
    }

    let cancelled = false;

    const refreshOpenChat = async () => {
      try {
        const response = await messageAPI.getRequestMessages(requestId);
        const messages = getMessageArray(response);

        if (cancelled) return;

        setRequestMessages(messages);
        setMessageError("");
        markThreadMessagesSeen(requestId, messages);
      } catch (error) {
        if (!cancelled) {
          setMessageError(error.message || "Failed to refresh messages");
        }
      }
    };

    refreshOpenChat();

    const timer = window.setInterval(refreshOpenChat, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [activeModal, selectedChatRequest?.id, messageSeenStorageKey]);

  const clientDocuments = useMemo(() => {
    const quotationDocuments = projectRequests
      .filter((request) => request.quotationId)
      .map((request) => ({
        id: `quotation-${request.quotationId}`,
        title: request.quotationTitle || "Project Quotation",
        type: "Quotation",
        project: request.title || "Project Request",
        date: request.createdAt || "Available",
      }));

    const paymentReceipts = paymentHistory.map((payment) => ({
      id: `payment-${payment.id}`,
      title: "Payment Receipt",
      type: "Receipt",
      project: payment.projectName || "Project",
      date: payment.paidAt
        ? new Date(payment.paidAt).toLocaleDateString()
        : "Available",
    }));

    return [...quotationDocuments, ...paymentReceipts];
  }, [projectRequests, paymentHistory]);

  const clientNotifications = useMemo(() => {
    const requestNotifications = projectRequests.slice(0, 6).map((request) => ({
      id: `request-${request.id}`,
      text: `${request.title || "Project request"}: ${request.status || "Pending"}.`,
    }));

    const paymentNotifications = activeProjects
      .filter((project) => Number(project.pendingAmount || 0) > 0)
      .slice(0, 3)
      .map((project) => ({
        id: `payment-${project.id}`,
        text: `${project.projectName || "Project"} has a pending payment of ${formatFullCurrency(
          project.pendingAmount,
        )}.`,
      }));

    const deliveryNotifications = systemNotifications
      .filter((item) =>
        [
          "supplier_delivered_to_site",
          "delivery_verified",
          "delivery_issue_reported",
        ].includes(String(item.type || item.notification_type || "")),
      )
      .slice(0, 6)
      .map((item) => ({
        id: `system-${item.id}`,
        text: `${item.projectTitle || item.project_title || "Project"}: ${
          item.message || item.title || "Material delivery update"
        }`,
      }));

    return [
      ...deliveryNotifications,
      ...requestNotifications,
      ...paymentNotifications,
    ].slice(0, 12);
  }, [projectRequests, activeProjects, systemNotifications]);

  const filteredCompanies = useMemo(() => {
    const keyword = (
      activeModule === "companies" ? companySearchTerm : searchTerm
    )
      .trim()
      .toLowerCase();

    return companies.filter((company) =>
      [
        company.name,
        company.address,
        company.specialization,
        company.registrationNo,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword),
    );
  }, [companies, companySearchTerm, searchTerm, activeModule]);

  const filteredRequests = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase();

    return projectRequests.filter((request) =>
      [request.title, request.companyName, request.location, request.status]
        .join(" ")
        .toLowerCase()
        .includes(keyword),
    );
  }, [projectRequests, searchTerm]);

  const sidebarItems = [
    ["dashboard", "Client Dashboard", LayoutDashboard],
    ["companies", "Find Companies", Building2],
    ["requests", "My Requests", ClipboardList],
    ["projects", "Active Projects", Hammer],
    ["payments", "Payments", WalletCards],
    ["documents", "Documents", FileText],
    ["deliveries", "Material Deliveries", PackageCheck],
    ["issues", "Support & Issues", AlertCircle],
  ];

  const stats = [
    [
      "Registered Companies",
      companies.length,
      "Available companies",
      Building2,
      "+ live",
      () => setActiveModule("companies"),
    ],
    [
      "Project Requests",
      projectRequests.length,
      "Total sent requests",
      ClipboardList,
      `${pendingRequests.length} pending`,
      () => setActiveModule("requests"),
    ],
    [
      "Active Projects",
      activeProjects.length,
      "Accepted requests",
      CheckCircle2,
      "+ progress",
      () => setActiveModule("projects"),
    ],
    [
      "Pending Payments",
      formatCompactCurrency(totalPendingPayments),
      "Project-wise payments",
      WalletCards,
      "DB pay",
      () => setActiveModule("payments"),
    ],
    [
      "Documents",
      clientDocuments.length,
      "Project files",
      FileText,
      "view files",
      () => setActiveModule("documents"),
    ],
    [
      "Messages",
      messageThreads.length,
      "Available project chats",
      MessageSquareText,
      `${unreadMessageCount} unread`,
      () => setActiveModal("messagesInbox"),
    ],
  ];

  const closeModal = () => {
    setActiveModal(null);
    setSelectedCompany(null);
    setSelectedRequest(null);
    setSelectedProject(null);
    setSelectedPaymentProject(null);
    setSelectedChatCompany(null);
    setSelectedChatRequest(null);
    setRequestMessages([]);
    setChatMessage("");
    setChatImages([]);
    setMessageError("");
    setPaymentStatus("");
  };

  const handleLogout = () => {
    localStorage.removeItem("sitevision_token");
    localStorage.removeItem("sitevision_user");
    localStorage.removeItem("siteVisionUser");
    localStorage.removeItem("user");
    localStorage.removeItem("authUser");
    localStorage.removeItem("currentUser");
    window.location.href = "/signup";
  };

  const openProjectRequestModal = (company) => {
    setSelectedCompany(company);
    setProjectForm({
      title: "",
      location: "",
      type: "",
      siteSize: "",
      numberOfFloors: "",
      startDate: "",
      description: "",
      specialRequirements: "",
      photos: [],
    });
    setActiveModal("requestProject");
  };

  const updateProjectField = (field, value) => {
    setProjectForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleProjectPhotoUpload = (event) => {
    const files = Array.from(event.target.files || []);
    const totalFiles = projectForm.photos.length + files.length;

    if (totalFiles > 10) {
      alert("You can upload maximum 10 photos.");
      event.target.value = "";
      return;
    }

    const newPhotos = files.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));

    setProjectForm((prev) => ({
      ...prev,
      photos: [...prev.photos, ...newPhotos],
    }));

    event.target.value = "";
  };

  const removeProjectPhoto = (photoId) => {
    setProjectForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((photo) => photo.id !== photoId),
    }));
  };

  const handleProjectRequest = async (event) => {
    event.preventDefault();

    if (!selectedCompany) return;

    try {
      const photos = await Promise.all(
        projectForm.photos
          .filter((photo) => photo.file)
          .map((photo) => fileToDataUrl(photo.file)),
      );

      const response = await projectRequestAPI.createRequest({
        companyId: selectedCompany.id,
        title: projectForm.title,
        description: projectForm.description,
        location: projectForm.location,
        projectType: projectForm.type,
        siteSize: projectForm.siteSize,
        numberOfFloors: projectForm.numberOfFloors,
        specialRequirements: projectForm.specialRequirements,
        expectedStartDate: projectForm.startDate || null,
        expectedEndDate: null,
        photos,
      });

      const newRequest = {
        id: response.data?.id || Date.now(),
        companyId: selectedCompany.id,
        companyName: selectedCompany.name,
        title: projectForm.title,
        location: projectForm.location,
        type: projectForm.type || "Project Request",
        siteSize: projectForm.siteSize || "Not specified",
        numberOfFloors: projectForm.numberOfFloors || "Not specified",
        startDate: projectForm.startDate || "Not specified",
        description: projectForm.description,
        specialRequirements: projectForm.specialRequirements,
        photos: projectForm.photos,
        status: "Pending Review",
        createdAt: new Date().toLocaleDateString(),
      };

      setProjectRequests((prev) => [newRequest, ...prev]);
      closeModal();
      alert(
        "Project request sent successfully. The company will review your site details and prepare a quotation after inspection.",
      );
    } catch (error) {
      alert(error.message || "Failed to send project request");
    }
  };

  const handleAcceptQuotation = async (quotationId) => {
    if (!quotationId) return;

    const confirmed = window.confirm(
      "Are you sure you want to accept this quotation? After accepting, the project will become active.",
    );

    if (!confirmed) return;

    try {
      await projectRequestAPI.acceptQuotation(quotationId);
      await loadClientRequests();
      await loadClientProjects();
      await loadClientPayments();

      closeModal();
      alert("Quotation accepted. Your project has now started.");
    } catch (error) {
      alert(error.message || "Failed to accept quotation");
    }
  };

  const handleRejectQuotation = async (quotationId) => {
    if (!quotationId) return;

    const confirmed = window.confirm(
      "Are you sure you want to reject this quotation?",
    );

    if (!confirmed) return;

    try {
      await projectRequestAPI.rejectQuotation(quotationId);
      await loadClientRequests();

      closeModal();
      alert("Quotation rejected.");
    } catch (error) {
      alert(error.message || "Failed to reject quotation");
    }
  };

  const openCompanyWebsite = (website) => {
    if (!website) {
      alert("Website is not available for this company yet.");
      return;
    }

    window.open(website, "_blank", "noopener,noreferrer");
  };

  const openProjectDetails = (project) => {
    setSelectedProject(project);
    setActiveModal("projectDetails");
  };

  const openRequestDetails = (request) => {
    setSelectedRequest(request);
    setActiveModal("requestDetails");
  };

  const openPaymentForm = (project) => {
    if (!project) return;

    const pendingAmount = Number(project.pendingAmount || 0);
    const defaultPercentage = "100";
    const defaultAmount = Math.round(((pendingAmount * 100) / 100) * 100) / 100;

    setSelectedPaymentProject(project);
    setPaymentForm({
      cardHolder: "",
      cardNumber: "",
      expiryDate: "",
      cvv: "",
      amount: String(defaultAmount),
      percentage: defaultPercentage,
    });
    setPaymentStatus("");
    setActiveModal("paymentForm");
  };

  const updatePaymentField = (field, value) => {
    setPaymentForm((prev) => {
      if (field === "percentage" && selectedPaymentProject) {
        const pendingAmount = Number(selectedPaymentProject.pendingAmount || 0);
        const percentage = Number(value || 0);
        const calculatedAmount =
          Math.round(((pendingAmount * percentage) / 100) * 100) / 100;

        return {
          ...prev,
          percentage: String(value),
          amount: String(calculatedAmount),
        };
      }

      if (field === "cardNumber") {
        return {
          ...prev,
          cardNumber: formatCardNumber(value),
        };
      }

      if (field === "expiryDate") {
        return {
          ...prev,
          expiryDate: formatExpiryDate(value),
        };
      }

      if (field === "cvv") {
        return {
          ...prev,
          cvv: String(value || "")
            .replace(/\D/g, "")
            .slice(0, 4),
        };
      }

      return {
        ...prev,
        [field]: value,
      };
    });

    setPaymentStatus("");
  };

  const handleProjectPayment = async (event) => {
    event.preventDefault();

    if (!selectedPaymentProject) return;

    const cardDigits = getCardDigits(paymentForm.cardNumber);
    const cvvDigits = String(paymentForm.cvv || "").replace(/\D/g, "");
    const pendingAmount = Number(selectedPaymentProject.pendingAmount || 0);
    const amount = Number(paymentForm.amount || 0);
    const percentage = Number(paymentForm.percentage || 0);

    if (pendingAmount <= 0) {
      setPaymentStatus("This project is already fully paid.");
      return;
    }

    if (paymentForm.cardHolder.trim().length < 2) {
      setPaymentStatus("Please enter a valid card holder name.");
      return;
    }

    if (cardDigits.length !== 16) {
      setPaymentStatus("Card number must contain 16 digits.");
      return;
    }

    if (!isValidFutureExpiry(paymentForm.expiryDate)) {
      setPaymentStatus(
        "Please enter a valid future expiry date in MM/YY format.",
      );
      return;
    }

    if (!/^\d{3,4}$/.test(cvvDigits)) {
      setPaymentStatus("CVV must contain 3 or 4 digits.");
      return;
    }

    if (!amount || amount <= 0 || !percentage) {
      setPaymentStatus("Please select a valid payment percentage.");
      return;
    }

    if (amount > pendingAmount) {
      setPaymentStatus("Payment amount cannot exceed pending amount.");
      return;
    }

    try {
      const projectId =
        selectedPaymentProject.id || selectedPaymentProject.projectId;

      const response = await paymentAPI.createProjectPayment(projectId, {
        cardHolder: paymentForm.cardHolder,
        cardNumber: paymentForm.cardNumber,
        expiryDate: paymentForm.expiryDate,
        cvv: paymentForm.cvv,
        percentage,
      });

      const payment = response?.data?.payment;
      const summary = response?.data?.summary;

      if (payment) {
        setPaymentHistory((prev) => [payment, ...prev]);
      }

      if (summary) {
        setPaymentProjectSummaries((prev) => {
          const withoutCurrent = prev.filter(
            (item) => String(item.projectId) !== String(summary.projectId),
          );

          return [summary, ...withoutCurrent];
        });

        setSelectedPaymentProject((prev) =>
          prev
            ? {
                ...prev,
                paidAmount: Number(summary.paidAmount || 0),
                pendingAmount: Number(summary.pendingAmount || 0),
              }
            : prev,
        );

        setPaymentForm((prev) => ({
          ...prev,
          amount: String(summary.pendingAmount || 0),
          percentage: Number(summary.pendingAmount || 0) > 0 ? "100" : "0",
        }));
      }

      setPaymentStatus(
        `Payment saved to database. Paid ${formatFullCurrency(
          payment?.amount || amount,
        )}. Remaining pending payment: ${formatFullCurrency(
          summary?.pendingAmount || 0,
        )}.`,
      );

      await loadClientProjects();
      await loadClientPayments();
    } catch (error) {
      setPaymentStatus(error.message || "Failed to save payment to database.");
    }
  };

  const openChatModal = async (requestOrProject) => {
    if (!requestOrProject) {
      alert("No project request selected for chat.");
      return;
    }

    const requestId = requestOrProject.requestId || requestOrProject.id;
    const companyId = requestOrProject.companyId;
    const companyName = requestOrProject.companyName || "Construction Company";

    try {
      setSelectedChatRequest({
        id: requestId,
        companyId,
        companyName,
        title: requestOrProject.title || requestOrProject.projectName,
      });
      setSelectedChatCompany({
        id: companyId,
        name: companyName,
      });
      setRequestMessages([]);
      setMessageError("");
      setChatMessage("");
      setChatImages([]);
      setActiveModal("chat");

      const response = await messageAPI.getRequestMessages(requestId);
      const messages = getMessageArray(response);
      setRequestMessages(messages);
      markThreadMessagesSeen(requestId, messages);
    } catch (error) {
      setMessageError(error.message || "Failed to load messages");
    }
  };

  const openChatFromInbox = async (requestOrProject) => {
    const requestId = requestOrProject?.requestId || requestOrProject?.id;
    markThreadMessagesSeen(requestId);
    await openChatModal(requestOrProject);
  };

  const handleChatImageUpload = (event) => {
    const files = Array.from(event.target.files || []);
    const newImages = files.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }));

    setChatImages((prev) => [...prev, ...newImages]);
    event.target.value = "";
  };

  const removeChatImage = (imageId) => {
    setChatImages((prev) => prev.filter((image) => image.id !== imageId));
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    if (!selectedChatRequest) {
      alert("No project request selected for chat.");
      return;
    }

    if (!chatMessage.trim() && chatImages.length === 0) return;

    try {
      const attachments = await Promise.all(
        chatImages
          .filter((image) => image.file)
          .map((image) => fileToDataUrl(image.file)),
      );

      const response = await messageAPI.sendRequestMessage(
        selectedChatRequest.id,
        chatMessage,
        attachments,
      );

      const newMessage = response?.data || response;

      if (newMessage?.id) {
        setRequestMessages((prev) => [...prev, newMessage]);
      } else {
        const reloadResponse = await messageAPI.getRequestMessages(
          selectedChatRequest.id,
        );
        setRequestMessages(getMessageArray(reloadResponse));
      }

      setChatMessage("");
      setChatImages([]);
      setMessageError("");
      await Promise.all([
        loadClientRequests(),
        loadClientProjects(),
        refreshMessageInbox(),
      ]);
    } catch (error) {
      setMessageError(error.message || "Failed to send message");
    }
  };

  const renderMainContent = () => {
    if (activeModule === "dashboard") {
      return (
        <DashboardOverview
          stats={stats}
          requests={projectRequests}
          setActiveModule={setActiveModule}
          openProject={openProjectDetails}
          openRequest={openRequestDetails}
        />
      );
    }
  
  if (activeModule === "companies") {
      return (
        <CompaniesPanel
          companies={filteredCompanies}
          companySearchTerm={companySearchTerm}
          setCompanySearchTerm={setCompanySearchTerm}
          companyLoadError={companyLoadError}
          openWebsite={openCompanyWebsite}
          openRequest={openProjectRequestModal}
          openReviews={openCompanyReviews} // 👈 INTHA LINE ADD PANNUNGA
          reload={loadCompanies}
        />
      );
    }
  
    if (activeModule === "requests") {
      return (
        <RequestsPanel
          requests={filteredRequests}
          isLoading={isLoadingRequests}
          error={requestError}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          reload={loadClientRequests}
          openRequest={openRequestDetails}
          openChat={openChatModal}
        />
      );
    }

    if (activeModule === "projects") {
      return (
        <ProjectsPanel
          projects={activeProjects}
          openProject={openProjectDetails}
          openChat={openChatModal}
        />
      );
    }

    if (activeModule === "payments") {
      return (
        <PaymentsPanel
          materialReports={clientMaterialReports}
          shortages={materialShortageDeliveries}
          refreshReports={loadClientMaterialReports}
          refreshShortages={loadClientSupplierDeliveries}
          onViewBudgetReport={(reportId) => {
            setSelectedBudgetReportId(reportId);
            setActiveModule("documents");
          }}
        />
      );
    }

    if (activeModule === "deliveries") {
      return (
        <ClientSupplierDeliveriesPanel
          orders={supplierDeliveries}
          shortages={materialShortageDeliveries.filter((item) =>
            [
              "sent_to_supplier",
              "delivering",
              "pending_confirmation",
              "delivered",
              "verified",
              "issue_reported",
            ].includes(String(item.status || "").toLowerCase()),
          )}
          error={supplierDeliveryError}
          refresh={loadClientSupplierDeliveries}
        />
      );
    }

    if (activeModule === "documents") {
      return (
        <DocumentsPanel
          documents={clientDocuments || []}
          materialReports={clientMaterialReports || []}
          refreshReports={loadClientMaterialReports}
          selectedReportId={selectedBudgetReportId}
          clearSelectedReport={() => setSelectedBudgetReportId(null)}
        />
      );
    }

    if (activeModule === "issues") {
      return <UserIssuesPanel />;
    }

    return null;
  };

  const [moduleTitle, moduleDescription] =
    moduleInfo[activeModule] || moduleInfo.dashboard;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#070A0F] px-3 py-4 text-white sm:px-4 sm:py-5 lg:px-6 lg:py-6">
      <div className="mx-auto w-full max-w-[1720px]">
        <div className="grid min-w-0 gap-4 lg:gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
          {isSidebarOpen && (
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm xl:hidden"
            />
          )}

          <aside
            className={`${isSidebarOpen ? "flex" : "hidden"} fixed bottom-3 left-3 top-3 z-[80] w-[min(86vw,290px)] flex-col overflow-y-auto rounded-[2rem] border border-slate-800 bg-slate-950 p-4 shadow-2xl shadow-black/40 xl:sticky xl:top-6 xl:flex xl:min-h-[calc(100vh-48px)] xl:w-auto xl:self-start xl:overflow-visible xl:bg-slate-950/70 xl:shadow-xl xl:shadow-black/20`}
          >
            <div className="mb-6 rounded-3xl border border-amber-500/20 bg-amber-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-black">
                  <Home size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-extrabold text-white">{userName}</h2>
                  <p className="text-xs text-slate-400">Client Workspace</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-300 transition hover:border-amber-500 hover:text-amber-400 xl:hidden"
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <nav className="space-y-2">
              {sidebarItems.map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveModule(id);
                    setIsSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-bold transition ${
                    activeModule === id
                      ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                      : "text-slate-300 hover:bg-slate-900 hover:text-amber-400"
                  }`}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </nav>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-sm font-extrabold text-red-300 transition hover:border-red-400 hover:bg-red-500 hover:text-white"
            >
              <LogOut size={18} />
              Logout
            </button>

            <div className="mt-auto pt-6">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs text-slate-500">Logged in client</p>
                <h3 className="mt-2 font-extrabold text-white">{userName}</h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Online
                </p>
              </div>
            </div>
          </aside>

          <main className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
            <section className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-3 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-5">
              <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsSidebarOpen(true)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400 xl:hidden"
                    aria-label="Open navigation menu"
                  >
                    <Menu size={20} />
                  </button>
                  <div className="relative min-w-0 flex-1">
                  <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
                  />
                  <input
                    type="text"
                    placeholder="Search companies, requests, projects, documents..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="w-full rounded-2xl border border-slate-800 bg-[#0B1120] py-3 pl-12 pr-4 text-sm text-white outline-none transition focus:border-amber-500"
                  />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveModule("companies")}
                    className="flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
                  >
                    <Plus size={18} />
                    New Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal("messagesInbox")}
                    aria-label="Open messages"
                    className="relative rounded-2xl border border-slate-800 p-3 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <MessageSquareText size={19} />
                    {unreadMessageCount > 0 && (
                      <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 text-center text-xs font-extrabold text-white">
                        {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModal("notifications")}
                    aria-label="Open notifications"
                    className="relative rounded-2xl border border-slate-800 p-3 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <Bell size={19} />
                    <span className="absolute -right-1 -top-1 rounded-full bg-amber-500 px-1.5 text-xs font-bold text-black">
                      {clientNotifications.length}
                    </span>
                  </button>
                </div>
              </div>
            </section>

            <section className="relative overflow-hidden rounded-[2rem] border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-[#111827] p-7 shadow-xl shadow-black/20 lg:p-8">
              <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl" />
              <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />

              <div className="relative z-10">
                <p className="mb-3 text-sm font-bold uppercase tracking-[0.3em] text-amber-400">
                  {moduleTitle}
                </p>
                <h1 className="max-w-4xl text-3xl font-extrabold leading-tight text-white lg:text-4xl">
                  Welcome back, {userName} 👋
                </h1>
                <p className="mt-3 max-w-3xl text-slate-400">
                  {moduleDescription}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <TodayBadge />
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-300">
                    Live Data
                  </span>
                  <WeatherBadge />
                </div>
              </div>
            </section>

            {renderMainContent()}
          </main>
        </div>
      </div>

      {activeModal === "requestProject" && selectedCompany && (
        <Modal title="Project Request" close={closeModal}>
          <ProjectRequestForm
            company={selectedCompany}
            form={projectForm}
            updateField={updateProjectField}
            onPhotoUpload={handleProjectPhotoUpload}
            onRemovePhoto={removeProjectPhoto}
            onSubmit={handleProjectRequest}
            onCancel={closeModal}
          />
        </Modal>
      )}
      {/* 👇 CLIENT REVIEWS MODAL */}
      {reviewModalCompany && (
        <Modal title={`Reviews - ${reviewModalCompany.name}`} close={() => setReviewModalCompany(null)}>
          <div className="flex items-center gap-3 mb-6">
            <h3 className="text-3xl font-black text-white">{Number(reviewModalCompany.rating).toFixed(1)}</h3>
            <div className="flex text-amber-400">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={20} className={s <= Math.round(Number(reviewModalCompany.rating)) ? "fill-amber-400" : "text-slate-600"} />
              ))}
            </div>
            <span className="text-sm text-slate-400">({reviewModalCompany.reviewCount} Reviews)</span>
          </div>

          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {isLoadingReviews ? (
              <p className="text-slate-400 text-sm">Loading reviews...</p>
            ) : companyReviews.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400 text-sm">
                No client reviews submitted for this company yet.
              </div>
            ) : (
              companyReviews.map((rev) => (
                <div key={rev.id} className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-bold text-white text-sm">{rev.clientName || "Client"}</h4>
                      <p className="text-xs text-amber-500 mt-0.5">Project: {rev.projectName}</p>
                    </div>
                    <div className="flex text-amber-400">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star key={s} size={14} className={s <= Number(rev.rating) ? "fill-amber-400" : "text-slate-600"} />
                      ))}
                    </div>
                  </div>
                  {rev.clientReview ? (
                    <p className="text-sm leading-relaxed text-slate-300 italic bg-slate-950/50 p-3 rounded-xl border border-slate-800/50">
                      "{rev.clientReview}"
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 italic">No comment provided.</p>
                  )}
                  <p className="text-[10px] text-slate-500 text-right mt-3">
                    {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString("en-GB") : ""}
                  </p>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
      {activeModal === "projectDetails" && selectedProject && (
        <Modal title="Project Details" close={closeModal}>
          <ProjectDetails project={selectedProject} openChat={openChatModal} />
        </Modal>
      )}

      {activeModal === "requestDetails" && selectedRequest && (
        <Modal title="Request Details" close={closeModal}>
          <RequestDetails
            request={selectedRequest}
            openChat={openChatModal}
            onAcceptQuotation={handleAcceptQuotation}
            onRejectQuotation={handleRejectQuotation}
          />
        </Modal>
      )}

      {activeModal === "paymentForm" && selectedPaymentProject && (
        <Modal title="Project Payment" close={closeModal}>
          <PaymentForm
            project={selectedPaymentProject}
            form={paymentForm}
            status={paymentStatus}
            updateField={updatePaymentField}
            onSubmit={handleProjectPayment}
          />
        </Modal>
      )}

      {activeModal === "messagesInbox" && (
        <Modal title="Messages" close={closeModal}>
          <MessagesPanel
            chatItems={messageThreads}
            companies={companies}
            openChat={openChatFromInbox}
            unreadCountForThread={unreadCountForThread}
            messageInbox={messageInbox}
          />
        </Modal>
      )}

      {activeModal === "chat" && selectedChatCompany && (
        <Modal title="Chat with Company" close={closeModal}>
          <ChatPanel
            company={selectedChatCompany}
            messages={requestMessages}
            messageError={messageError}
            chatMessage={chatMessage}
            setChatMessage={setChatMessage}
            chatImages={chatImages}
            onImageUpload={handleChatImageUpload}
            onRemoveImage={removeChatImage}
            onSend={handleSendMessage}
          />
        </Modal>
      )}

      {activeModal === "notifications" && (
        <Modal title="Notifications" close={closeModal}>
          {clientNotifications.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-slate-400">
              No notifications found in the database yet.
            </div>
          ) : (
            <div className="space-y-3">
              {clientNotifications.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-slate-300"
                >
                  {item.text}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </main>
  );
}

function UserIssuesPanel() {
  const [issues, setIssues] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [userReplies, setUserReplies] = useState({});

  const fetchIssues = async () => {
    try {
      setIsLoading(true);
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch("http://localhost:5000/api/admin/issues", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setIssues(data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  const handleSubmitIssue = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch("http://localhost:5000/api/admin/issues", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ subject, description }),
      });
      const data = await res.json();
      if (data.success) {
        setStatusMsg({
          type: "success",
          text: "Problem reported successfully to Administrator!",
        });
        setSubject("");
        setDescription("");
        fetchIssues();
      } else {
        setStatusMsg({ type: "error", text: data.message });
      }
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

const handleSendUserReply = async (issueId, existingReply) => {
    const userText = String(userReplies[issueId] || "").trim();
    if (!userText) return;

    const combinedReply = existingReply
      ? `${existingReply}\n\nClient Reply: ${userText}`
      : `Client Reply: ${userText}`;

    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("sitevision_token");
      const res = await fetch(
        `http://localhost:5000/api/admin/issues/${issueId}/reply`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ admin_reply: combinedReply }),
        },
      );
      const data = await res.json();
      if (data.success) {
        setUserReplies((prev) => ({ ...prev, [issueId]: "" }));
        fetchIssues();
      } else {
        alert(data.message);
      }
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="text-2xl font-extrabold text-white">Report a Problem</h2>
        <p className="mt-1 text-sm text-slate-400">
          Facing website or system issues? Send a report directly to the Admin.
        </p>

        {statusMsg.text && (
          <div
            className={`mt-4 rounded-xl p-3 text-sm font-bold ${
              statusMsg.type === "success"
                ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                : "bg-red-500/10 text-red-300 border border-red-500/30"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={handleSubmitIssue} className="mt-4 space-y-4">
          <input
            type="text"
            placeholder="Issue Subject (e.g. Payment button not working)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <textarea
            rows="3"
            placeholder="Describe your problem clearly..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black hover:bg-amber-400 transition"
          >
            Submit Issue to Admin
          </button>
        </form>
      </div>

      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="text-xl font-extrabold text-white">
          Your Reported Issues & Admin Status
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Track resolution progress and check replies from the Admin team.
        </p>

        {isLoading ? (
          <p className="mt-4 text-slate-400">Loading your reports...</p>
        ) : issues.length === 0 ? (
          <p className="mt-4 text-slate-500">
            You haven't reported any problems yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {issues.map((item) => {
              const currentInput = userReplies[item.id] || "";

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-extrabold text-white">
                        {item.subject}
                      </h3>
                      <p className="mt-1 text-sm text-slate-300">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                        item.status === "Solved"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                          : item.status === "Preparing to Solve"
                            ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.admin_reply && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-200 space-y-2">
                      <p className="font-extrabold text-amber-400">
                        Conversation / Admin Reply:
                      </p>
                      <div className="whitespace-pre-wrap leading-6">
                        {item.admin_reply}
                      </div>
                    </div>
                  )}

                  {/* User Reply Input Box */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-3">
                    <textarea
                      rows="2"
                      placeholder="Type your reply to admin..."
                      value={currentInput}
                      onChange={(e) =>
                        setUserReplies((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Submitted on:{" "}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleSendUserReply(item.id, item.admin_reply)
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black hover:bg-amber-400 transition"
                      >
                        <Send size={14} /> Send Reply
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

function TodayBadge() {
  const [today, setToday] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setToday(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="rounded-full border border-slate-700 bg-slate-950/70 px-4 py-2 text-sm text-slate-300">
      {getTodayLabel(today)}
    </span>
  );
}

function WeatherBadge() {
  const [weather, setWeather] = useState({
    isLoading: true,
    temperature: null,
    label: "Loading weather...",
  });

  useEffect(() => {
    const loadWeather = async (latitude = 6.9271, longitude = 79.8612) => {
      try {
        const response = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`,
        );
        const data = await response.json();
        const current = data.current_weather;

        if (!current) throw new Error("Weather unavailable");

        setWeather({
          isLoading: false,
          temperature: Math.round(current.temperature),
          label: weatherCodes[current.weathercode] || "Live Weather",
        });
      } catch {
        setWeather({
          isLoading: false,
          temperature: null,
          label: "Weather unavailable",
        });
      }
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          loadWeather(position.coords.latitude, position.coords.longitude);
        },
        () => loadWeather(),
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 10 * 60 * 1000,
        },
      );
    } else {
      loadWeather();
    }
  }, []);

  return (
    <span className="flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-sm text-amber-300">
      <CloudSun size={16} />
      {weather.isLoading
        ? "Loading weather..."
        : weather.temperature !== null
          ? `${weather.temperature}°C ${weather.label}`
          : weather.label}
    </span>
  );
}

function StatValue({ value }) {
  const textValue = String(value);

  return (
    <h2
      title={textValue}
      className={`mt-2 w-full whitespace-nowrap font-extrabold leading-none text-white ${
        textValue.length > 12
          ? "text-[1.05rem] sm:text-[1.2rem] xl:text-[1.35rem]"
          : textValue.length > 8
            ? "text-2xl xl:text-[1.65rem]"
            : "text-3xl"
      }`}
    >
      {textValue}
    </h2>
  );
}

function ClientSupplierDeliveriesPanel({ orders = [], shortages = [], error, refresh }) {
  const [selectedDeliveryProject, setSelectedDeliveryProject] = useState(null);

  const formatDate = (value) => {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleString("en-GB");
  };

  const label = (value) =>
    String(value || "pending")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (character) => character.toUpperCase());

  const badgeClass = (value) => {
    const status = String(value || "").toLowerCase();

    if (["confirmed", "completed"].includes(status)) {
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    }

    if (status === "issue_reported" || status === "cancelled") {
      return "border-red-500/30 bg-red-500/10 text-red-300";
    }

    if (["delivering", "delivered", "pending_confirmation"].includes(status)) {
      return "border-blue-500/30 bg-blue-500/10 text-blue-300";
    }

    return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  };

  const getProjectId = (order) =>
    order.projectId ||
    order.project_id ||
    order.projectRequestId ||
    order.project_request_id ||
    order.requestId ||
    order.request_id ||
    null;

  const getProjectName = (order) =>
    order.projectTitle ||
    order.projectName ||
    order.project_title ||
    order.project_name ||
    "Construction Project";

  const getCompanyName = (order) =>
    order.companyName || order.company_name || "Construction Company";

  const getSupervisorName = (order) =>
    order.supervisorName || order.supervisor_name || "Not assigned";

  const deliveryProjects = useMemo(() => {
    const grouped = new Map();

    orders.forEach((order) => {
      const projectId = getProjectId(order);
      const projectName = getProjectName(order);

      const key = projectId
        ? `project-${projectId}`
        : `project-name-${String(projectName).trim().toLowerCase()}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          projectId,
          projectName,
          companyName: getCompanyName(order),
          supervisorName: getSupervisorName(order),
          orders: [],
          shortages: [],
        });
      }

      const project = grouped.get(key);
      project.orders.push(order);

      if (
        (!project.companyName ||
          project.companyName === "Construction Company") &&
        getCompanyName(order)
      ) {
        project.companyName = getCompanyName(order);
      }

      if (
        (!project.supervisorName ||
          project.supervisorName === "Not assigned") &&
        getSupervisorName(order)
      ) {
        project.supervisorName = getSupervisorName(order);
      }
    });

    shortages.forEach((shortage) => {
      const projectId =
        shortage.projectId ||
        shortage.project_id ||
        shortage.projectRequestId ||
        shortage.project_request_id ||
        null;
      const projectName =
        shortage.projectTitle ||
        shortage.projectName ||
        shortage.project_title ||
        shortage.project_name ||
        "Construction Project";
      const key = projectId
        ? `project-${projectId}`
        : `project-name-${String(projectName).trim().toLowerCase()}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          key,
          projectId,
          projectName,
          companyName:
            shortage.companyName ||
            shortage.company_name ||
            "Construction Company",
          supervisorName:
            shortage.supervisorName ||
            shortage.supervisor_name ||
            "Not assigned",
          orders: [],
          shortages: [],
        });
      }

      grouped.get(key).shortages.push(shortage);
    });

    return Array.from(grouped.values()).map((project) => {
      const summary = project.orders.reduce(
        (total, order) => ({
          totalItems:
            total.totalItems +
            Number(
              order.deliverySummary?.totalItems ??
                (Array.isArray(order.items) ? order.items.length : 0),
            ),
          deliveredItems:
            total.deliveredItems +
            Number(order.deliverySummary?.deliveredItems || 0),
          supervisorConfirmedItems:
            total.supervisorConfirmedItems +
            Number(order.deliverySummary?.supervisorConfirmedItems || 0),
          issueItems:
            total.issueItems + Number(order.deliverySummary?.issueItems || 0),
        }),
        {
          totalItems: 0,
          deliveredItems: 0,
          supervisorConfirmedItems: 0,
          issueItems: 0,
        },
      );

      const statuses = project.orders.map((order) =>
        String(order.status || "pending").toLowerCase(),
      );
      const shortageStatuses = (project.shortages || []).map((item) =>
        String(item.status || "pending").toLowerCase(),
      );
      const allStatuses = [...statuses, ...shortageStatuses];

      const shortageSummary = {
        total: (project.shortages || []).length,
        verified: (project.shortages || []).filter(
          (item) => String(item.status || "").toLowerCase() === "verified",
        ).length,
        issues: (project.shortages || []).filter(
          (item) => String(item.status || "").toLowerCase() === "issue_reported",
        ).length,
      };

      let overallStatus = allStatuses[0] || "pending";

      if (
        summary.issueItems > 0 ||
        shortageSummary.issues > 0 ||
        allStatuses.includes("cancelled")
      ) {
        overallStatus =
          summary.issueItems > 0 || shortageSummary.issues > 0
            ? "issue_reported"
            : "cancelled";
      } else if (
        allStatuses.length > 0 &&
        allStatuses.every((status) =>
          ["confirmed", "completed", "verified"].includes(status),
        )
      ) {
        overallStatus = "completed";
      } else if (
        allStatuses.some((status) =>
          ["delivering", "delivered", "pending_confirmation"].includes(status),
        )
      ) {
        overallStatus = "delivering";
      }

      return {
        ...project,
        summary,
        shortageSummary,
        overallStatus,
        supplierCount: new Set(
          [
            ...project.orders.map(
              (order) => order.supplierName || order.supplier_name,
            ),
            ...(project.shortages || []).map(
              (item) => item.supplierName || item.supplier_name,
            ),
          ].filter(Boolean),
        ).size,
      };
    });
  }, [orders, shortages]);

  return (
    <>
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Material Delivery Tracker
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a project to view supplier deliveries and supervisor
              verification details.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-amber-400 transition hover:border-amber-500"
          >
            <RefreshCcw size={16} />
            Refresh Now
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-300">
            {error}
          </div>
        )}

        {deliveryProjects.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
            No supplier deliveries are connected to your projects yet.
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {deliveryProjects.map((project) => (
              <button
                key={project.key}
                type="button"
                onClick={() => setSelectedDeliveryProject(project)}
                className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left shadow-lg shadow-black/10 transition hover:-translate-y-1 hover:border-amber-500/60 hover:bg-slate-900/80"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                      Project{" "}
                      {project.projectId
                        ? `#${project.projectId}`
                        : "ID not available"}
                    </p>

                    <h3 className="mt-2 truncate text-xl font-extrabold text-white">
                      {project.projectName}
                    </h3>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold ${badgeClass(project.overallStatus)}`}
                  >
                    {label(project.overallStatus)}
                  </span>
                </div>

                <div className="mt-5 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                  <div>
                    <p className="text-xs text-slate-500">
                      Construction Company
                    </p>
                    <p className="mt-1 font-bold text-slate-200">
                      {project.companyName}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">Supervisor</p>
                    <p className="mt-1 font-bold text-slate-200">
                      {project.supervisorName}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-[11px] text-slate-500">Orders</p>
                    <p className="mt-1 font-extrabold text-white">
                      {project.orders.length}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-[11px] text-slate-500">Delivered</p>
                    <p className="mt-1 font-extrabold text-white">
                      {project.summary.deliveredItems}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-[11px] text-slate-500">Confirmed</p>
                    <p className="mt-1 font-extrabold text-white">
                      {project.summary.supervisorConfirmedItems}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-[11px] text-slate-500">Shortages</p>
                    <p className="mt-1 font-extrabold text-white">
                      {project.shortageSummary?.verified || 0}/
                      {project.shortageSummary?.total || 0}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                  <p className="text-xs text-slate-500">
                    {project.supplierCount || project.orders.length} supplier
                    {project.supplierCount === 1 ? "" : "s"}
                  </p>
                  <span className="text-sm font-extrabold text-amber-400 transition group-hover:text-amber-300">
                    View Delivery Details →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedDeliveryProject && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDeliveryProject(null);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-[2rem] border border-slate-700 bg-[#080D18] shadow-2xl shadow-black/60">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-800 bg-[#080D18]/95 p-6 backdrop-blur">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                  Project{" "}
                  {selectedDeliveryProject.projectId
                    ? `#${selectedDeliveryProject.projectId}`
                    : "ID not available"}
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-white md:text-3xl">
                  {selectedDeliveryProject.projectName}
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Company: {selectedDeliveryProject.companyName} • Supervisor:{" "}
                  {selectedDeliveryProject.supervisorName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDeliveryProject(null)}
                className="rounded-2xl border border-slate-700 p-3 text-slate-300 transition hover:border-red-500/60 hover:bg-red-500/10 hover:text-red-300"
                aria-label="Close delivery details"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">Accepted items</p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {selectedDeliveryProject.summary.totalItems}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">Delivered</p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {selectedDeliveryProject.summary.deliveredItems}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">Supervisor confirmed</p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {selectedDeliveryProject.summary.supervisorConfirmedItems}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">Issues</p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {selectedDeliveryProject.summary.issueItems}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                  <p className="text-xs text-slate-500">Shortages Verified</p>
                  <p className="mt-2 text-xl font-extrabold text-white">
                    {selectedDeliveryProject.shortageSummary?.verified || 0}/
                    {selectedDeliveryProject.shortageSummary?.total || 0}
                  </p>
                </div>
              </div>

              {selectedDeliveryProject.orders.map((order) => (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1120]"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-start">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                        Final Order #{order.id}
                      </p>
                      <h3 className="mt-2 text-xl font-extrabold text-white">
                        {order.supplierName ||
                          order.supplier_name ||
                          "Supplier"}
                      </h3>
                    </div>

                    <span
                      className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold ${badgeClass(order.status)}`}
                    >
                      {label(order.status)}
                    </span>
                  </div>

                  <div className="space-y-3 p-5">
                    {(order.items || []).length === 0 ? (
                      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
                        No material items are available for this final order.
                      </div>
                    ) : (
                      (order.items || []).map((item) => {
                        const totalQuantity =
                          Number(item.orderedNowQuantity || 0) +
                          Number(item.orderedLaterQuantity || 0);

                        const confirmationStatus =
                          item.supervisorConfirmationStatus ||
                          (item.status === "delivered"
                            ? "pending_confirmation"
                            : "waiting_for_delivery");

                        return (
                          <div
                            key={item.id}
                            className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 lg:grid-cols-[1.2fr_0.8fr_0.8fr]"
                          >
                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-400">
                                {item.stageName || "Project Stage"}
                              </p>
                              <p className="mt-1 font-extrabold text-white">
                                {item.itemName}
                              </p>
                              <p className="mt-2 text-sm text-slate-400">
                                Accepted: {totalQuantity} {item.unit || ""}
                              </p>

                              {item.deliveryNote && (
                                <p className="mt-2 text-sm text-slate-400">
                                  Supplier note: {item.deliveryNote}
                                </p>
                              )}
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Supplier update
                              </p>
                              <span
                                className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(item.status)}`}
                              >
                                {label(item.status)}
                              </span>
                              <p className="mt-3 text-xs text-slate-500">
                                Delivery: {formatDate(item.deliveryDate)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-slate-500">
                                Supervisor result
                              </p>
                              <span
                                className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(confirmationStatus)}`}
                              >
                                {label(confirmationStatus)}
                              </span>

                              {item.supervisorConfirmedQuantity !== null &&
                                item.supervisorConfirmedQuantity !==
                                  undefined && (
                                  <p className="mt-3 text-xs text-slate-400">
                                    Received: {item.supervisorConfirmedQuantity}{" "}
                                    {item.unit || ""}
                                  </p>
                                )}
                              {(item.supervisorConfirmationNote ||
                                item.supervisorIssueNote) && (
                                <p className="mt-2 text-xs text-slate-400">
                                  {item.supervisorConfirmationNote ||
                                    item.supervisorIssueNote}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </article>
              ))}

              {(selectedDeliveryProject.shortages || []).length > 0 && (
                <section className="rounded-3xl border border-amber-500/20 bg-amber-500/[0.04] p-5">
                  <div className="mb-4">
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                      During Construction
                    </p>
                    <h3 className="mt-1 text-xl font-extrabold text-white">
                      Material Shortage Deliveries
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {selectedDeliveryProject.shortages.map((shortage) => (
                      <div
                        key={shortage.id}
                        className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                      >
                        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                          <div>
                            <p className="font-extrabold text-white">
                              {shortage.materialName || shortage.material || "Material"}
                            </p>
                            <p className="mt-1 text-sm text-slate-400">
                              Requested: {shortage.requestedQuantity || shortage.quantity} {shortage.unit || ""}
                            </p>
                            <p className="mt-1 text-sm text-slate-400">
                              Supplier: {shortage.supplierName || "Supplier"}
                            </p>
                          </div>
                          <span className={`rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(shortage.status)}`}>
                            {label(shortage.status)}
                          </span>
                        </div>

                        {shortage.supervisorIssueNote && (
                          <p className="mt-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-200">
                            Issue: {shortage.supervisorIssueNote}
                          </p>
                        )}
                        {shortage.supervisorConfirmationNote && (
                          <p className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                            Supervisor: {shortage.supervisorConfirmationNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DashboardOverview({ stats, requests, setActiveModule, openProject, openRequest }) {
  return (
    <div className="space-y-6">
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {stats.map(([title, value, description, Icon, trend, action]) => (
          <button
            key={title}
            type="button"
            onClick={action}
            className="min-h-[178px] rounded-3xl border border-slate-800 bg-slate-950/70 p-5 text-left shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-amber-500/60"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
              <Icon size={23} />
            </div>
            <p className="text-sm font-semibold text-slate-400">{title}</p>
            <StatValue value={value} />
            <p className="mt-2 text-xs text-emerald-400">{trend}</p>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </button>
        ))}
      </section>

      <section className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-2xl font-extrabold text-white">
              Recent Project Activity
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Latest requests and accepted projects from your dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule("requests")}
            className="rounded-2xl border border-slate-800 px-4 py-2 text-sm font-bold text-amber-400 transition hover:border-amber-500"
          >
            View All
          </button>
        </div>

        {requests.length === 0 ? (
          <p className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-slate-400">
            No recent requests yet.
          </p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {requests.slice(0, 4).map((request) => (
              <button
                key={request.id}
                type="button"
                onClick={() => openRequest(request)}
                className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:border-amber-500/60"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-bold text-amber-400">
                      {request.companyName}
                    </p>
                    <h4 className="mt-2 text-lg font-extrabold text-white">
                      {request.title}
                    </h4>
                  </div>
                  <RequestStatusBadge status={request.status} />
                </div>
                <p className="mt-3 text-sm text-slate-400">
                  {request.location} • {request.budget}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  Requested: {request.createdAt}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}



import { MessageSquare } from "lucide-react"; // File mela ithayum import pannikonga

function CompaniesPanel({
  companies,
  companySearchTerm,
  setCompanySearchTerm,
  companyLoadError,
  openWebsite,
  openRequest,
  openReviews, // 👈 Puthusa vanthurukku
  reload,
}) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            Find Construction Companies
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Browse companies and send your project request with details.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={companySearchTerm}
            onChange={(event) => setCompanySearchTerm(event.target.value)}
            placeholder="Search companies"
            className="rounded-2xl border border-slate-800 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={reload}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
          >
            <RefreshCcw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {companyLoadError && (
        <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-300">
          {companyLoadError}
        </div>
      )}

      {companies.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          No registered construction companies found.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {companies.map((company) => (
            <CompanyCard
              key={company.id}
              company={company}
              openWebsite={openWebsite}
              openRequest={openRequest}
              openReviews={openReviews} // 👈 Pass to card
            />
          ))}
        </div>
      )}
    </section>
  );
}

function CompanyCard({ company, openWebsite, openRequest, openReviews }) {
  const isNew = Number(company.rating) === 0;

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#0B1120] p-5 transition hover:-translate-y-1 hover:border-amber-500/60">
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
          <Building2 size={32} />
        </div>
        <div className="flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                {company.name}
              </h3>
              <p className="mt-1 text-sm font-semibold text-amber-400">
                {company.specialization}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openReviews(company)}
              className="flex w-fit items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-sm font-bold text-amber-300 hover:bg-amber-500 hover:text-black transition"
              title="Click to view client reviews"
            >
              <Star size={16} className={isNew ? "text-amber-500/50" : "fill-amber-400 text-amber-400"} />
              <span>{isNew ? "New" : Number(company.rating).toFixed(1)}</span>
              {!isNew && <span className="text-[10px] opacity-75 ml-0.5">({company.reviewCount})</span>}
            </button>
          </div>

          <div className="mt-4 space-y-2 text-sm text-slate-400">
            <p className="flex items-center gap-2">
              <MapPin size={17} className="text-amber-400" />
              {company.address}
            </p>
            <p className="flex items-center gap-2">
              <FileText size={17} className="text-amber-400" />
              Reg No: {company.registrationNo}
            </p>
            <p className="flex items-center gap-2">
              <PackageCheck size={17} className="text-amber-400" />
              {company.projects} completed projects
            </p>
          </div>

          <p className="mt-4 text-sm leading-6 text-slate-300">
            {company.description}
          </p>
        </div>
      </div>

      <div className="mt-5 border-t border-slate-800/80 pt-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => openWebsite(company.website)}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
          >
            Visit Website
            <ExternalLink size={17} />
          </button>
          <button
            type="button"
            onClick={() => openRequest(company)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
          >
            Request Project
            <Send size={17} />
          </button>
        </div>
        <button
          type="button"
          onClick={() => openReviews(company)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 py-2.5 text-xs font-extrabold text-slate-400 transition hover:border-amber-500 hover:text-amber-400"
        >
          <MessageSquare size={15} /> View Client Reviews & Ratings
        </button>
      </div>
    </div>
  );
}

function RequestsPanel({
  requests,
  isLoading,
  error,
  searchTerm,
  setSearchTerm,
  reload,
  openRequest,
  openChat,
}) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">
            My Project Requests
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Check request status and message companies after acceptance.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search requests"
            className="rounded-2xl border border-slate-800 bg-[#0B1120] px-4 py-3 text-sm text-white outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={reload}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
          >
            <RefreshCcw size={17} />
            Refresh
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          Loading project requests...
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-300">
          {error}
        </div>
      )}

      {!isLoading && requests.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          You have not sent any project requests yet.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {requests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              openRequest={openRequest}
              openChat={openChat}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function RequestCard({ request, openRequest, openChat }) {
  return (
    <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={() => openRequest(request)}
          className="text-left"
        >
          <p className="text-sm font-bold text-amber-400">
            {request.companyName}
          </p>
          <h3 className="mt-2 text-xl font-extrabold text-white">
            {request.title}
          </h3>
        </button>
        <RequestStatusBadge status={request.status} />
      </div>

      <div className="space-y-2 text-sm text-slate-400">
        <p>Location: {request.location}</p>
        <p>Budget: {request.budget}</p>
        <p>Requested: {request.createdAt}</p>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => openRequest(request)}
          className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
        >
          View Details
        </button>

        {isChatAllowed(request.status) && (
          <button
            type="button"
            onClick={() => openChat(request)}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
          >
            Message Company
            <MessageSquareText size={17} />
          </button>
        )}
      </div>
    </div>
  );
}

function RequestStatusBadge({ status }) {
  return (
    <span
      className={`w-fit rounded-full border px-3 py-1 text-xs font-bold ${
        status === "Accepted"
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          : status === "Rejected"
            ? "border-red-500/30 bg-red-500/10 text-red-300"
            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
      }`}
    >
      {status}
    </span>
  );
}

function ProjectsPanel({ projects, openProject, openChat }) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-white">Active Projects</h2>
        <p className="mt-1 text-sm text-slate-400">
          Accepted project requests will appear here as active projects.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          You do not have active projects yet.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectSmallCard
              key={project.id}
              project={project}
              openProject={openProject}
              openChat={openChat}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectSmallCard({ project, openProject, openChat, onRateProject }) {
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [rating, setRating] = useState(project.rating || 5);
  const [review, setReview] = useState(project.client_review || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const progressPercent = Number(project.progress || 0);
  const isCompleted = progressPercent >= 100 || String(project.status).toLowerCase().includes("complete");

  const submitRating = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const token = localStorage.getItem("token") || localStorage.getItem("sitevision_token");
      const res = await fetch(`http://localhost:5000/api/projects/${project.id}/rating`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating, review }),
      });
      const data = await res.json();
      if (data.success) {
        alert("Thank you! Your rating and feedback were shared with the company and admin.");
        project.rating = rating;
        project.client_review = review;
        setShowRatingModal(false);
        if (typeof onRateProject === "function") onRateProject();
      } else {
        alert(data.message || "Failed to submit rating.");
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-3xl border p-5 transition-all duration-300 ${
          isCompleted
            ? "border-emerald-500/50 bg-emerald-950/20 shadow-xl shadow-emerald-500/10 hover:border-emerald-400"
            : "border-slate-800 bg-[#0B1120] hover:-translate-y-1 hover:border-amber-500/60"
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-white">{project.projectName}</h3>
            <p className="mt-1 text-sm text-amber-400">{project.companyName}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              isCompleted
                ? "border border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                : "bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {isCompleted ? "Completed" : project.status}
          </span>
        </div>

        <p className="text-sm text-slate-400">{project.location}</p>
        <p className="mt-1 text-sm text-slate-400">Stage: {project.currentStage}</p>

        <div className="mt-5">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-slate-400">Progress</span>
            <span className={`font-bold ${isCompleted ? "text-emerald-400" : "text-amber-400"}`}>
              {progressPercent}%
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                isCompleted ? "bg-emerald-400 shadow-sm shadow-emerald-400/50" : "bg-amber-500"
              }`}
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
        </div>

        {/* Existing Rating Display if already submitted */}
        {project.rating && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <div className="flex items-center gap-1.5 text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={15}
                  className={i < Number(project.rating) ? "fill-amber-400 text-amber-400" : "text-slate-600"}
                />
              ))}
              <span className="ml-1 text-xs font-bold text-white">({project.rating}/5)</span>
            </div>
            {project.client_review && (
              <p className="mt-1 text-xs text-slate-300 italic">"{project.client_review}"</p>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => openProject(project)}
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
          >
            View Details
          </button>

          {isCompleted ? (
            <button
              type="button"
              onClick={() => setShowRatingModal(true)}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-black transition hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
            >
              <Star size={16} className="fill-black" />
              {project.rating ? "Edit Rating & Review" : "Rate & Review Project"}
            </button>
          ) : (
            openChat && (
              <button
                type="button"
                onClick={() => openChat(project)}
                className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-extrabold text-black transition hover:bg-amber-400"
              >
                Message Company
              </button>
            )
          )}
        </div>
      </div>

      {/* Rating & Feedback Modal for Client */}
      {showRatingModal && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowRatingModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-[2rem] border border-emerald-500/30 bg-[#070A0F] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">Project Completed 🎉</p>
                <h3 className="mt-1 text-xl font-black text-white">Rate Your Experience</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRatingModal(false)}
                className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={submitRating} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400">Select Star Rating</label>
                <div className="mt-2 flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 transition hover:scale-125"
                    >
                      <Star
                        size={28}
                        className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-600"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-400">Your Feedback Review</label>
                <textarea
                  rows="3"
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Share feedback on construction quality, timelines, supervisor work, etc."
                  className="mt-1 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-extrabold text-black transition hover:bg-emerald-400 shadow-lg shadow-emerald-500/20 disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Submit Rating & Review"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function getMaterialReportMeta(report = {}) {
  const items = Array.isArray(report?.items) ? report.items : [];
  const charges = Array.isArray(report?.charges) ? report.charges : [];

  const materialSubtotal = Number(
    report?.materialSubtotal ?? report?.material_subtotal ?? 0,
  );

  const additionalCharges = Number(
    report?.additionalChargesTotal ?? report?.additional_charges_total ?? 0,
  );

  const totalAmount = Number(
    report?.totalAmount ??
      report?.total_amount ??
      materialSubtotal + additionalCharges,
  );

  return {
    id: report?.id,
    projectId:
      report?.projectId ||
      report?.project_id ||
      report?.projectRequestId ||
      report?.project_request_id ||
      report?.requestId ||
      report?.request_id ||
      report?.id ||
      "N/A",
    projectTitle:
      report?.projectTitle ||
      report?.project_title ||
      report?.title ||
      "Construction Project",
    reportTitle: report?.title || "Material Quotation Report",
    companyName:
      report?.companyName ||
      report?.company_name ||
      report?.constructionCompanyName ||
      report?.construction_company_name ||
      "Construction Company",
    supervisorName:
      report?.supervisorName || report?.supervisor_name || "Not assigned",
    materialSubtotal,
    additionalCharges,
    totalAmount,
    status: String(report?.status || "sent")
      .trim()
      .toLowerCase(),
    estimatedWorkingDays:
      report?.estimatedWorkingDays ||
      report?.estimated_working_days ||
      "Not specified",
    sentAt:
      report?.sentAt ||
      report?.sent_at ||
      report?.createdAt ||
      report?.created_at ||
      null,
    items,
    charges,
    companyNote: report?.companyNote || report?.company_note || "",
    clientNote: report?.clientNote || report?.client_note || "",
  };
}

function getMaterialPaymentPlanForReport(plans = [], reportId) {
  return (
    plans.find(
      (plan) => String(plan?.reportId || plan?.report_id) === String(reportId),
    ) || null
  );
}

function getMaterialPaymentSummary(
  report,
  plan,
  paymentPlan = "full",
  monthlyMonths = 3,
) {
  const meta = getMaterialReportMeta(report);

  const planType = String(
    plan?.planType ||
      plan?.paymentPlan ||
      plan?.plan_type ||
      paymentPlan ||
      "full",
  )
    .trim()
    .toLowerCase();

  const installmentCount = Number(
    plan?.installmentCount ??
      plan?.installment_count ??
      plan?.totalInstallments ??
      (planType === "full"
        ? 1
        : planType === "half"
          ? 2
          : Number(monthlyMonths || 3)),
  );

  const completedInstallments = Number(
    plan?.completedInstallments ?? plan?.completed_installments ?? 0,
  );

  const nextInstallment = Number(
    plan?.nextInstallmentNumber ??
      plan?.next_installment_number ??
      completedInstallments + 1,
  );

  const paidAmount = Number(plan?.paidAmount ?? plan?.paid_amount ?? 0);

  const remainingAmount = Number(
    plan?.remainingAmount ?? plan?.remaining_amount ?? meta.totalAmount,
  );

  const fullyPaid =
    String(plan?.paymentStatus || plan?.status || "")
      .trim()
      .toLowerCase() === "fully_paid" ||
    (Boolean(plan) && remainingAmount <= 0);

  const installmentAmount = Number(
    plan?.installmentAmount ??
      plan?.installment_amount ??
      meta.totalAmount /
        (planType === "full"
          ? 1
          : planType === "half"
            ? 2
            : Number(monthlyMonths || 3)),
  );

  const nextPayment = fullyPaid
    ? 0
    : Math.max(0, Math.min(remainingAmount, installmentAmount));

  return {
    ...meta,
    planType,
    installmentCount,
    completedInstallments,
    nextInstallment,
    paidAmount,
    remainingAmount,
    fullyPaid,
    nextPayment,
    nextDueDate: plan?.nextDueDate || plan?.next_due_date || null,
  };
}

function pdfEscape(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapPdfText(value, maxLength = 88) {
  const text = String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return [""];

  const words = text.split(" ");
  const lines = [];
  let current = "";

  words.forEach((word) => {
    if (!current) {
      current = word;
      return;
    }

    if (`${current} ${word}`.length <= maxLength) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  });

  if (current) lines.push(current);
  return lines;
}

function buildSimplePdfBlob(lines = []) {
  const safeLines = lines.flatMap((line) => wrapPdfText(line));
  const linesPerPage = 48;
  const pages = [];

  for (let index = 0; index < safeLines.length; index += linesPerPage) {
    pages.push(safeLines.slice(index, index + linesPerPage));
  }

  if (pages.length === 0) pages.push(["SiteVision Material Budget Report"]);

  const objects = {};
  const pageObjectIds = [];
  const fontObjectId = 3;

  pages.forEach((pageLines, pageIndex) => {
    const pageObjectId = 4 + pageIndex * 2;
    const contentObjectId = pageObjectId + 1;

    pageObjectIds.push(pageObjectId);

    const streamLines = [
      "BT",
      "/F1 10 Tf",
      "42 800 Td",
      "14 TL",
      ...pageLines.map((line) => `(${pdfEscape(line)}) Tj T*`),
      "ET",
    ];

    const stream = streamLines.join("\n");

    objects[contentObjectId] =
      `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`;

    objects[pageObjectId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 ${fontObjectId} 0 R >> >> ` +
      `/Contents ${contentObjectId} 0 R >>`;
  });

  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageObjectIds
    .map((id) => `${id} 0 R`)
    .join(" ")}] /Count ${pageObjectIds.length} >>`;
  objects[fontObjectId] =
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  const maxObjectId = Math.max(...Object.keys(objects).map(Number));
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = new Array(maxObjectId + 1).fill(0);
  let byteLength = 0;

  const push = (value) => {
    const bytes = encoder.encode(value);
    chunks.push(bytes);
    byteLength += bytes.length;
  };

  push("%PDF-1.4\n");

  for (let id = 1; id <= maxObjectId; id += 1) {
    offsets[id] = byteLength;
    push(`${id} 0 obj\n${objects[id]}\nendobj\n`);
  }

  const xrefOffset = byteLength;
  push(`xref\n0 ${maxObjectId + 1}\n`);
  push("0000000000 65535 f \n");

  for (let id = 1; id <= maxObjectId; id += 1) {
    push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }

  push(
    `trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF`,
  );

  return new Blob(chunks, { type: "application/pdf" });
}

function downloadMaterialBudgetReportPdf(report) {
  const meta = getMaterialReportMeta(report);
  const lines = [
    "SITEVISION - MATERIAL BUDGET REPORT",
    "",
    `Report: ${meta.reportTitle}`,
    `Project: ${meta.projectTitle}`,
    `Project ID: ${meta.projectId}`,
    `Construction Company: ${meta.companyName}`,
    `Supervisor: ${meta.supervisorName}`,
    `Status: ${meta.status.replaceAll("_", " ").toUpperCase()}`,
    `Sent: ${meta.sentAt ? new Date(meta.sentAt).toLocaleString() : "Not available"}`,
    "",
    "BUDGET SUMMARY",
    `Material Subtotal: ${formatFullCurrency(meta.materialSubtotal)}`,
    `Additional Charges: ${formatFullCurrency(meta.additionalCharges)}`,
    `Final Total Budget: ${formatFullCurrency(meta.totalAmount)}`,
    `Estimated Duration: ${meta.estimatedWorkingDays}`,
    "",
    "SELECTED MATERIAL ITEMS",
  ];

  if (meta.items.length === 0) {
    lines.push("No selected material items.");
  } else {
    meta.items.forEach((item, index) => {
      const quantity =
        Number(item?.selectedNowQuantity ?? item?.selected_now_quantity ?? 0) +
          Number(
            item?.selectedLaterQuantity ?? item?.selected_later_quantity ?? 0,
          ) || Number(item?.requestedQuantity ?? item?.requested_quantity ?? 0);

      lines.push(
        `${index + 1}. ` +
          `${item?.stageName || item?.stage_name || "Stage"} | ` +
          `${item?.itemName || item?.item_name || item?.itemNameSnapshot || item?.item_name_snapshot || "Material"} | ` +
          `${item?.supplierName || item?.supplier_name || item?.supplierNameSnapshot || item?.supplier_name_snapshot || "Supplier"} | ` +
          `${quantity} ${item?.unit || ""} | ` +
          `Unit ${formatFullCurrency(item?.unitPrice ?? item?.unit_price ?? 0)} | ` +
          `Total ${formatFullCurrency(item?.lineTotal ?? item?.line_total ?? 0)}`,
      );
    });
  }

  lines.push("", "ADDITIONAL CHARGES");

  if (meta.charges.length === 0) {
    lines.push("No additional charges.");
  } else {
    meta.charges.forEach((charge, index) => {
      const amount =
        charge?.lineTotal ??
        charge?.line_total ??
        Number(charge?.quantity || 1) *
          Number(charge?.unitPrice ?? charge?.unit_price ?? 0);

      lines.push(
        `${index + 1}. ` +
          `${charge?.chargeName || charge?.charge_name || "Additional Charge"} | ` +
          `${charge?.description || charge?.chargeType || charge?.charge_type || "Project charge"} | ` +
          `${formatFullCurrency(amount)}`,
      );
    });
  }

  if (meta.companyNote) {
    lines.push("", "COMPANY NOTE", meta.companyNote);
  }

  if (meta.clientNote) {
    lines.push("", "CLIENT NOTE", meta.clientNote);
  }

  lines.push("", "Generated from SiteVision Construction Management System.");

  const blob = buildSimplePdfBlob(lines);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  const safeProjectName = String(meta.projectTitle || "Project")
    .replace(/[^a-z0-9]+/gi, "_")
    .replace(/^_+|_+$/g, "");

  anchor.href = url;
  anchor.download = `SiteVision_${safeProjectName || "Project"}_Material_Budget_Report.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PaymentsPanel({
  materialReports = [],
  shortages = [],
  refreshReports,
  refreshShortages,
  onViewBudgetReport,
}) {
  const safeReports = Array.isArray(materialReports) ? materialReports : [];
  const [plans, setPlans] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [form, setForm] = useState({
    paymentPlan: "full",
    monthlyMonths: "3",
    cardHolder: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  });
  const [paymentStatus, setPaymentStatus] = useState("");
  const [loadingPayment, setLoadingPayment] = useState(false);

  const loadPlans = async () => {
    try {
      if (typeof paymentAPI.getClientMaterialReportPayments !== "function") {
        setPlans([]);
        return;
      }

      const response = await paymentAPI.getClientMaterialReportPayments();
      const data = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.data?.items)
          ? response.data.items
          : [];

      setPlans(data);
    } catch (error) {
      console.error("Failed to load material report payments:", error);
      setPlans([]);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const openMaterialPayment = (report) => {
    const plan = getMaterialPaymentPlanForReport(plans, report?.id);
    const summary = getMaterialPaymentSummary(report, plan);

    if (summary.status !== "accepted") {
      return;
    }

    if (summary.fullyPaid) {
      return;
    }

    setSelectedReport(report);
    setPaymentStatus("");
    setForm({
      paymentPlan: plan?.planType || plan?.plan_type || "full",
      monthlyMonths: String(
        plan?.installmentCount || plan?.installment_count || 3,
      ),
      cardHolder: "",
      cardNumber: "",
      expiryDate: "",
      cvv: "",
    });
  };

  const updatePaymentForm = (field, value) => {
    setPaymentStatus("");

    setForm((previous) => {
      if (field === "cardNumber") {
        return { ...previous, cardNumber: formatCardNumber(value) };
      }

      if (field === "expiryDate") {
        return { ...previous, expiryDate: formatExpiryDate(value) };
      }

      if (field === "cvv") {
        return {
          ...previous,
          cvv: String(value || "")
            .replace(/\D/g, "")
            .slice(0, 4),
        };
      }

      return { ...previous, [field]: value };
    });
  };

  const makeMaterialPayment = async (event) => {
    event.preventDefault();

    if (!selectedReport?.id) return;

    const plan = getMaterialPaymentPlanForReport(plans, selectedReport.id);
    const selectedSummary = getMaterialPaymentSummary(
      selectedReport,
      plan,
      form.paymentPlan,
      Number(form.monthlyMonths || 3),
    );

    if (selectedSummary.status !== "accepted") {
      setPaymentStatus(
        "Accept the material budget report before making payment.",
      );
      return;
    }

    if (selectedSummary.fullyPaid) {
      setPaymentStatus("This project material budget is already fully paid.");
      return;
    }

    const cardDigits = getCardDigits(form.cardNumber);
    const cvvDigits = String(form.cvv || "").replace(/\D/g, "");

    if (String(form.cardHolder || "").trim().length < 2) {
      setPaymentStatus("Enter a valid card holder name.");
      return;
    }

    if (cardDigits.length !== 16) {
      setPaymentStatus("Card number must contain 16 digits.");
      return;
    }

    if (!isValidFutureExpiry(form.expiryDate)) {
      setPaymentStatus("Enter a valid future expiry date in MM/YY format.");
      return;
    }

    if (!/^\d{3,4}$/.test(cvvDigits)) {
      setPaymentStatus("CVV must contain 3 or 4 digits.");
      return;
    }

    const planType = String(
      plan?.planType || plan?.plan_type || form.paymentPlan || "full",
    )
      .trim()
      .toLowerCase();

    const monthlyMonths = Number(
      plan?.installmentCount ||
        plan?.installment_count ||
        form.monthlyMonths ||
        3,
    );

    try {
      setLoadingPayment(true);
      setPaymentStatus("");

      const response = await paymentAPI.createMaterialReportPayment(
        selectedReport.id,
        {
          paymentPlan: planType,
          monthlyMonths: planType === "monthly" ? monthlyMonths : undefined,
          cardHolder: form.cardHolder.trim(),
          cardNumber: form.cardNumber,
          expiryDate: form.expiryDate,
          cvv: form.cvv,
        },
      );

      const payment = response?.data?.payment;
      const summary = response?.data?.summary;

      setPaymentStatus(
        `Payment completed${
          payment?.amount ? `: ${formatFullCurrency(payment.amount)}` : ""
        }${
          summary?.remainingAmount !== undefined
            ? `. Remaining: ${formatFullCurrency(summary.remainingAmount)}.`
            : "."
        }`,
      );

      setForm((previous) => ({
        ...previous,
        cardNumber: "",
        expiryDate: "",
        cvv: "",
      }));

      await loadPlans();

      if (typeof refreshReports === "function") {
        await refreshReports();
      }
    } catch (error) {
      setPaymentStatus(error.message || "Payment failed.");
    } finally {
      setLoadingPayment(false);
    }
  };

  const totalOutstanding = safeReports.reduce((total, report) => {
    const plan = getMaterialPaymentPlanForReport(plans, report?.id);
    const summary = getMaterialPaymentSummary(report, plan);
    return (
      total +
      (summary.status === "accepted" ? Number(summary.remainingAmount || 0) : 0)
    );
  }, 0);

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Project Final Payments
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Final material budget payments are listed project by project.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-400">
              Total Outstanding
            </p>
            <p className="mt-1 text-lg font-extrabold text-white">
              {formatFullCurrency(totalOutstanding)}
            </p>
          </div>
        </div>

        {safeReports.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
            No final material budget reports are available yet.
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-2">
            {safeReports.map((report, reportIndex) => {
              const plan = getMaterialPaymentPlanForReport(plans, report?.id);
              const summary = getMaterialPaymentSummary(report, plan);

              const paymentLabel =
                summary.status === "rejected"
                  ? "Report Rejected"
                  : summary.status !== "accepted"
                    ? "Accept Report First"
                    : summary.fullyPaid
                      ? "Fully Paid"
                      : "Make a Payment";

              const canPay =
                summary.status === "accepted" && !summary.fullyPaid;

              return (
                <article
                  key={report?.id || `payment-report-${reportIndex}`}
                  className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 shadow-lg shadow-black/10"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                        Project #{summary.projectId}
                      </p>
                      <h3 className="mt-2 text-2xl font-extrabold text-white">
                        {summary.projectTitle}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Company:{" "}
                        <span className="font-bold text-slate-200">
                          {summary.companyName}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        Supervisor:{" "}
                        <span className="font-bold text-slate-200">
                          {summary.supervisorName}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`h-fit w-fit rounded-full border px-3 py-1.5 text-xs font-extrabold uppercase ${
                        summary.fullyPaid
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : summary.status === "accepted"
                            ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
                            : summary.status === "rejected"
                              ? "border-red-500/30 bg-red-500/10 text-red-300"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {summary.fullyPaid
                        ? "fully paid"
                        : summary.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-slate-500">
                        Final Budget
                      </p>
                      <p className="mt-2 font-extrabold text-white">
                        {formatFullCurrency(summary.totalAmount)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-emerald-400">
                        Paid
                      </p>
                      <p className="mt-2 font-extrabold text-white">
                        {formatFullCurrency(summary.paidAmount)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
                      <p className="text-xs uppercase tracking-[0.14em] text-amber-400">
                        Balance
                      </p>
                      <p className="mt-2 font-extrabold text-white">
                        {formatFullCurrency(summary.remainingAmount)}
                      </p>
                    </div>
                  </div>

                  {plan && (
                    <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <span>
                          Plan:{" "}
                          <strong className="text-blue-300">
                            {summary.planType.toUpperCase()}
                          </strong>
                        </span>
                        <span>
                          Installment:{" "}
                          <strong className="text-white">
                            {summary.fullyPaid
                              ? `${summary.installmentCount} of ${summary.installmentCount}`
                              : `${summary.nextInstallment} of ${summary.installmentCount}`}
                          </strong>
                        </span>
                        <span>
                          Next payment:{" "}
                          <strong className="text-amber-300">
                            {formatFullCurrency(summary.nextPayment)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="mt-5 flex flex-col justify-between gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:items-center">
                    <button
                      type="button"
                      onClick={() =>
                        typeof onViewBudgetReport === "function" &&
                        onViewBudgetReport(report?.id)
                      }
                      className="inline-flex items-center gap-2 text-sm font-extrabold text-blue-300 transition hover:text-blue-200"
                    >
                      <FileText size={17} />
                      View Budget Report
                    </button>

                    <button
                      type="button"
                      onClick={() => openMaterialPayment(report)}
                      disabled={!canPay}
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold transition ${
                        canPay
                          ? "bg-amber-500 text-black hover:bg-amber-400"
                          : "cursor-not-allowed bg-slate-800 text-slate-500"
                      }`}
                    >
                      <CreditCard size={17} />
                      {paymentLabel}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ShortagePaymentsSection
        shortages={shortages}
        refreshShortages={refreshShortages}
      />

      {selectedReport &&
        (() => {
          const plan = getMaterialPaymentPlanForReport(
            plans,
            selectedReport.id,
          );
          const summary = getMaterialPaymentSummary(
            selectedReport,
            plan,
            form.paymentPlan,
            Number(form.monthlyMonths || 3),
          );

          return (
            <Modal
              title={`Make a Payment - ${summary.projectTitle}`}
              close={() => {
                setSelectedReport(null);
                setPaymentStatus("");
              }}
            >
              <form onSubmit={makeMaterialPayment} className="space-y-5">
                <div className="grid gap-4 md:grid-cols-3">
                  {[
                    ["Final Budget", summary.totalAmount],
                    ["Paid", summary.paidAmount],
                    ["Balance", summary.remainingAmount],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                    >
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                        {label}
                      </p>
                      <p className="mt-2 text-lg font-extrabold text-white">
                        {formatFullCurrency(value)}
                      </p>
                    </div>
                  ))}
                </div>

                {!plan && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-sm font-bold text-slate-300">
                      Payment plan
                      <select
                        value={form.paymentPlan}
                        onChange={(event) =>
                          updatePaymentForm("paymentPlan", event.target.value)
                        }
                        className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                      >
                        <option value="full">Full payment</option>
                        <option value="half">Half payment</option>
                        <option value="monthly">Monthly payment</option>
                      </select>
                    </label>

                    {form.paymentPlan === "monthly" && (
                      <label className="text-sm font-bold text-slate-300">
                        Number of months
                        <select
                          value={form.monthlyMonths}
                          onChange={(event) =>
                            updatePaymentForm(
                              "monthlyMonths",
                              event.target.value,
                            )
                          }
                          className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                        >
                          {[2, 3, 6, 12].map((month) => (
                            <option key={month} value={month}>
                              {month} months
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                )}

                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-300">
                    Payment Summary
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <p className="text-sm text-slate-300">
                      Plan:{" "}
                      <strong className="text-white">
                        {summary.planType.toUpperCase()}
                      </strong>
                    </p>
                    <p className="text-sm text-slate-300">
                      Amount this payment:{" "}
                      <strong className="text-amber-300">
                        {formatFullCurrency(summary.nextPayment)}
                      </strong>
                    </p>
                  </div>
                </div>

                <InputField
                  label="Card Holder"
                  value={form.cardHolder}
                  onChange={(value) => updatePaymentForm("cardHolder", value)}
                  placeholder="Card holder name"
                  required
                />

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-300">
                    Card Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.cardNumber}
                    onChange={(event) =>
                      updatePaymentForm("cardNumber", event.target.value)
                    }
                    placeholder="0000 0000 0000 0000"
                    maxLength={19}
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Card number auto-formats into 4 digit groups.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-300">
                      Expiry Date
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form.expiryDate}
                      onChange={(event) =>
                        updatePaymentForm("expiryDate", event.target.value)
                      }
                      placeholder="MM/YY"
                      maxLength={5}
                      required
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-300">
                      CVV
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      value={form.cvv}
                      onChange={(event) =>
                        updatePaymentForm("cvv", event.target.value)
                      }
                      placeholder="123"
                      maxLength={4}
                      required
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                    />
                  </div>
                </div>

                {paymentStatus && (
                  <div
                    className={`rounded-2xl border p-4 text-sm font-bold ${
                      paymentStatus.toLowerCase().includes("completed")
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-red-500/30 bg-red-500/10 text-red-300"
                    }`}
                  >
                    {paymentStatus}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loadingPayment || summary.remainingAmount <= 0}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
                >
                  <CreditCard size={18} />
                  {loadingPayment
                    ? "Processing Payment..."
                    : `Pay ${formatFullCurrency(summary.nextPayment)}`}
                </button>
              </form>
            </Modal>
          );
        })()}
    </section>
  );
}

function ShortagePaymentsSection({ shortages = [], refreshShortages }) {
  const records = (Array.isArray(shortages) ? shortages : []).filter((item) => {
    const status = String(item.status || "").toLowerCase();
    const paymentStatus = String(
      item.paymentStatus || item.payment_status || "not_requested",
    ).toLowerCase();

    return (
      [
        "payment_requested",
        "paid",
        "delivering",
        "pending_confirmation",
        "delivered",
        "verified",
        "issue_reported",
      ].includes(status) ||
      paymentStatus === "completed"
    );
  });

  const [selectedShortage, setSelectedShortage] = useState(null);
  const [form, setForm] = useState({
    cardHolder: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
  });
  const [statusMessage, setStatusMessage] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  const updateForm = (field, value) => {
    setStatusMessage("");
    setForm((previous) => {
      if (field === "cardNumber") {
        return { ...previous, cardNumber: formatCardNumber(value) };
      }
      if (field === "expiryDate") {
        return { ...previous, expiryDate: formatExpiryDate(value) };
      }
      if (field === "cvv") {
        return {
          ...previous,
          cvv: String(value || "").replace(/\D/g, "").slice(0, 4),
        };
      }
      return { ...previous, [field]: value };
    });
  };

  const openPayment = (shortage) => {
    const status = String(shortage.status || "").toLowerCase();
    const paymentStatus = String(
      shortage.paymentStatus || shortage.payment_status || "",
    ).toLowerCase();

    if (status !== "payment_requested" || paymentStatus === "completed") return;

    setSelectedShortage(shortage);
    setStatusMessage("");
    setForm({
      cardHolder: "",
      cardNumber: "",
      expiryDate: "",
      cvv: "",
    });
  };

  const payShortage = async (event) => {
    event.preventDefault();
    if (!selectedShortage?.id) return;

    const cardDigits = getCardDigits(form.cardNumber);
    const cvvDigits = String(form.cvv || "").replace(/\D/g, "");

    if (String(form.cardHolder || "").trim().length < 2) {
      setStatusMessage("Enter a valid card holder name.");
      return;
    }
    if (cardDigits.length !== 16) {
      setStatusMessage("Card number must contain 16 digits.");
      return;
    }
    if (!isValidFutureExpiry(form.expiryDate)) {
      setStatusMessage("Enter a valid future expiry date in MM/YY format.");
      return;
    }
    if (!/^\d{3,4}$/.test(cvvDigits)) {
      setStatusMessage("CVV must contain 3 or 4 digits.");
      return;
    }

    try {
      setIsPaying(true);
      setStatusMessage("");

      const response = await supplierAPI.payMaterialShortage(
        selectedShortage.id,
        {
          cardHolder: String(form.cardHolder || "").trim(),
          cardNumber: form.cardNumber,
          expiryDate: form.expiryDate,
          cvv: form.cvv,
        },
      );

      const amount = Number(
        response?.data?.amount ||
          selectedShortage.shortageTotalAmount ||
          selectedShortage.shortage_total_amount ||
          0,
      );

      setStatusMessage(
        `Payment completed: ${formatFullCurrency(amount)}. The construction company can now pay the supplier 50% advance and unlock delivery.`,
      );

      setForm((previous) => ({
        ...previous,
        cardNumber: "",
        expiryDate: "",
        cvv: "",
      }));

      if (typeof refreshShortages === "function") {
        await refreshShortages();
      }
    } catch (error) {
      setStatusMessage(error.message || "Additional material payment failed.");
    } finally {
      setIsPaying(false);
    }
  };

  if (records.length === 0) return null;

  return (
    <div className="rounded-[2rem] border border-blue-500/20 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-blue-400">
          During Construction
        </p>
        <h2 className="mt-2 text-2xl font-extrabold text-white">
          Additional Material Payments
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          These are extra materials requested by the project supervisor. The selected supplier has submitted the price, and only the exact shortage quantity is charged here.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        {records.map((shortage) => {
          const status = String(shortage.status || "").toLowerCase();
          const paymentStatus = String(
            shortage.paymentStatus || shortage.payment_status || "not_requested",
          ).toLowerCase();
          const quantity = Number(
            shortage.requestedQuantity ?? shortage.requested_quantity ?? 0,
          );
          const unitPrice = Number(
            shortage.shortageUnitPrice ??
              shortage.shortage_unit_price ??
              shortage.suggestedUnitPrice ??
              shortage.suggested_unit_price ??
              0,
          );
          const totalAmount = Number(
            shortage.shortageTotalAmount ??
              shortage.shortage_total_amount ??
              quantity * unitPrice,
          );
          const paid = paymentStatus === "completed";
          const canPay = status === "payment_requested" && paymentStatus !== "completed";

          return (
            <article
              key={shortage.id}
              className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-400">
                    Project #{shortage.projectRequestId || shortage.projectId || "-"}
                  </p>
                  <h3 className="mt-2 text-xl font-black text-white">
                    {shortage.projectTitle || "Project"}
                  </h3>
                  <p className="mt-2 text-sm text-slate-400">
                    Material: <strong className="text-white">{shortage.materialName || shortage.material || "Material"}</strong>
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Supplier: <strong className="text-white">{shortage.supplierName || "Selected Supplier"}</strong>
                  </p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-extrabold uppercase ${
                    paid
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  }`}
                >
                  {paid ? "paid" : "payment required"}
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <p className="text-xs text-slate-500">Shortage Quantity</p>
                  <p className="mt-1 font-extrabold text-white">
                    {quantity} {shortage.unit || ""}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <p className="text-xs text-slate-500">Unit Price</p>
                  <p className="mt-1 font-extrabold text-white">
                    {formatFullCurrency(unitPrice)}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3">
                  <p className="text-xs text-amber-300">Amount Due</p>
                  <p className="mt-1 font-extrabold text-white">
                    {formatFullCurrency(totalAmount)}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <div className="text-sm text-slate-400">
                  Requested by: <strong className="text-slate-200">{shortage.supervisorName || "Supervisor"}</strong>
                  {shortage.shortageTransactionRef && (
                    <p className="mt-1 text-xs text-emerald-300">
                      Transaction: {shortage.shortageTransactionRef}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!canPay}
                  onClick={() => openPayment(shortage)}
                  className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold ${
                    canPay
                      ? "bg-amber-500 text-black hover:bg-amber-400"
                      : "cursor-not-allowed bg-slate-800 text-slate-500"
                  }`}
                >
                  <CreditCard size={17} />
                  {paid ? "Payment Completed" : "Pay Additional Material Amount"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {selectedShortage && (
        <Modal
          title={`Additional Material Payment - ${selectedShortage.materialName || selectedShortage.material || "Material"}`}
          close={() => {
            setSelectedShortage(null);
            setStatusMessage("");
          }}
        >
          <form onSubmit={payShortage} className="space-y-5">
            <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
              <p className="text-sm text-slate-300">
                Project: <strong className="text-white">{selectedShortage.projectTitle || "Project"}</strong>
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Additional amount: <strong className="text-amber-300">{formatFullCurrency(selectedShortage.shortageTotalAmount || selectedShortage.shortage_total_amount || 0)}</strong>
              </p>
              <p className="mt-2 text-xs text-slate-400">
                This is a full one-time payment for the required shortage quantity only.
              </p>
            </div>

            <InputField
              label="Card Holder"
              value={form.cardHolder}
              onChange={(value) => updateForm("cardHolder", value)}
              placeholder="Card holder name"
              required
            />

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-300">
                Card Number
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.cardNumber}
                onChange={(event) => updateForm("cardNumber", event.target.value)}
                placeholder="0000 0000 0000 0000"
                maxLength={19}
                required
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  Expiry Date
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.expiryDate}
                  onChange={(event) => updateForm("expiryDate", event.target.value)}
                  placeholder="MM/YY"
                  maxLength={5}
                  required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-300">
                  CVV
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  value={form.cvv}
                  onChange={(event) => updateForm("cvv", event.target.value)}
                  placeholder="123"
                  maxLength={4}
                  required
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
                />
              </div>
            </div>

            {statusMessage && (
              <div
                className={`rounded-2xl border p-4 text-sm font-bold ${
                  statusMessage.toLowerCase().includes("completed")
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-300"
                }`}
              >
                {statusMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isPaying}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:opacity-50"
            >
              <CreditCard size={18} />
              {isPaying
                ? "Processing Payment..."
                : `Pay ${formatFullCurrency(selectedShortage.shortageTotalAmount || selectedShortage.shortage_total_amount || 0)}`}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function MessagesPanel({
  chatItems,
  companies,
  openChat,
  unreadCountForThread = () => 0,
  messageInbox = {},
}) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold text-white">Messages</h2>
        <p className="mt-1 text-sm text-slate-400">
          Messages from construction companies are shown here from the moment a
          project request is sent, and the chat stays available as the project
          moves forward.
        </p>
      </div>

      {chatItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
          No project conversations are available yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {chatItems.map((item) => {
            const requestId = item.requestId || item.id;
            const unreadCount = unreadCountForThread(requestId);
            const threadMessages = messageInbox[String(requestId)] || [];
            const latestMessage =
              threadMessages.length > 0
                ? threadMessages[threadMessages.length - 1]
                : null;
            const latestSenderRole = getMessageSenderRole(latestMessage);
            const latestMessageBody = getMessageBody(latestMessage);

            return (
              <button
                key={`${requestId}-${item.companyId || "company"}`}
                type="button"
                onClick={() => openChat(item)}
                className={`relative flex items-center gap-4 rounded-3xl border bg-[#0B1120] p-5 text-left transition hover:border-amber-500/60 ${
                  unreadCount > 0 ? "border-amber-500/50" : "border-slate-800"
                }`}
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
                  <MessageSquareText size={24} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="truncate font-extrabold text-white">
                      {item.companyName || "Construction Company"}
                    </h3>
                    {unreadCount > 0 && (
                      <span className="shrink-0 rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-extrabold text-white">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-400">
                    {item.title || item.projectName || "Project Chat"}
                  </p>
                  <p className="mt-2 truncate text-xs text-slate-300">
                    {latestMessageBody
                      ? `${latestSenderRole === "client" ? "You" : "Company"}: ${latestMessageBody}`
                      : "Open conversation"}
                  </p>
                  <p className="mt-2 text-xs font-bold text-amber-400">
                    {formatRequestStatus(item.status)}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {companies.length > 0 && (
        <p className="mt-5 text-xs text-slate-500">
          Registered companies loaded: {companies.length}
        </p>
      )}
    </section>
  );
}

function DocumentsPanel({
  documents = [],
  materialReports = [],
  refreshReports,
  selectedReportId = null,
  clearSelectedReport,
}) {
  const safeDocuments = Array.isArray(documents) ? documents : [];
  const safeReports = Array.isArray(materialReports) ? materialReports : [];
  const [selectedReport, setSelectedReport] = useState(null);
  const [notes, setNotes] = useState({});
  const [actions, setActions] = useState({});

  const formatDate = (value) => {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
  };

  useEffect(() => {
    if (!selectedReportId) return;

    const matchedReport = safeReports.find(
      (report) => String(report?.id) === String(selectedReportId),
    );

    if (matchedReport) {
      setSelectedReport(matchedReport);

      if (typeof clearSelectedReport === "function") {
        clearSelectedReport();
      }
    }
  }, [selectedReportId, safeReports]);

  useEffect(() => {
    if (!selectedReport?.id) return;

    const refreshed = safeReports.find(
      (report) => String(report?.id) === String(selectedReport.id),
    );

    if (refreshed && refreshed !== selectedReport) {
      setSelectedReport(refreshed);
    }
  }, [safeReports, selectedReport?.id]);

  const setAction = (reportId, values) => {
    setActions((previous) => ({
      ...previous,
      [reportId]: {
        ...(previous[reportId] || {}),
        ...values,
      },
    }));
  };

  const decideReport = async (report, decision) => {
    const reportId = report?.id;
    const note = String(notes[reportId] || "").trim();

    if (!reportId) return;

    if (decision === "rejected" && !note) {
      setAction(reportId, {
        loading: false,
        type: "error",
        text: "Enter a reason before rejecting the report.",
      });
      return;
    }

    try {
      setAction(reportId, {
        loading: true,
        type: "",
        text: "",
      });

      await supplierAPI.respondToClientMaterialReport(reportId, {
        status: decision,
        note,
      });

      setAction(reportId, {
        loading: false,
        type: "success",
        text:
          decision === "accepted"
            ? "Material budget report accepted."
            : "Material budget report rejected.",
      });

      if (typeof refreshReports === "function") {
        await refreshReports();
      }
    } catch (error) {
      setAction(reportId, {
        loading: false,
        type: "error",
        text: error.message || "Failed to update the report.",
      });
    }
  };

  const renderReportDetails = (report) => {
    const meta = getMaterialReportMeta(report);
    const reportId = report?.id;
    const action = actions[reportId] || {};

    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                Material Budget Report
              </p>
              <h3 className="mt-2 text-2xl font-extrabold text-white">
                {meta.projectTitle}
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Project ID:{" "}
                <span className="font-bold text-slate-200">
                  #{meta.projectId}
                </span>
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Construction Company:{" "}
                <span className="font-bold text-slate-200">
                  {meta.companyName}
                </span>
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Supervisor:{" "}
                <span className="font-bold text-slate-200">
                  {meta.supervisorName}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Sent: {formatDate(meta.sentAt)}
              </p>
            </div>

            <span
              className={`h-fit w-fit rounded-full border px-4 py-2 text-xs font-extrabold uppercase ${
                meta.status === "accepted"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : meta.status === "rejected"
                    ? "border-red-500/30 bg-red-500/10 text-red-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {meta.status.replaceAll("_", " ")}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Material Subtotal", formatFullCurrency(meta.materialSubtotal)],
            ["Additional Charges", formatFullCurrency(meta.additionalCharges)],
            ["Total Budget", formatFullCurrency(meta.totalAmount)],
            ["Estimated Duration", String(meta.estimatedWorkingDays)],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
                {label}
              </p>
              <p className="mt-2 text-lg font-extrabold text-white">{value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <h4 className="text-lg font-extrabold text-white">
            Selected Material Items
          </h4>

          {meta.items.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No selected material items.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-500">
                    <th className="px-3 py-3">Stage</th>
                    <th className="px-3 py-3">Material</th>
                    <th className="px-3 py-3">Supplier</th>
                    <th className="px-3 py-3">Quantity</th>
                    <th className="px-3 py-3">Unit Price</th>
                    <th className="px-3 py-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {meta.items.map((item, itemIndex) => {
                    const quantity =
                      Number(
                        item?.selectedNowQuantity ??
                          item?.selected_now_quantity ??
                          0,
                      ) +
                        Number(
                          item?.selectedLaterQuantity ??
                            item?.selected_later_quantity ??
                            0,
                        ) ||
                      Number(
                        item?.requestedQuantity ??
                          item?.requested_quantity ??
                          0,
                      );

                    return (
                      <tr
                        key={item?.id || `${reportId}-item-${itemIndex}`}
                        className="border-b border-slate-800/70 text-slate-300"
                      >
                        <td className="px-3 py-4">
                          {item?.stageName || item?.stage_name || "Stage"}
                        </td>
                        <td className="px-3 py-4 font-bold text-white">
                          {item?.itemName ||
                            item?.item_name ||
                            item?.itemNameSnapshot ||
                            item?.item_name_snapshot ||
                            "Material"}
                        </td>
                        <td className="px-3 py-4">
                          {item?.supplierName ||
                            item?.supplier_name ||
                            item?.supplierNameSnapshot ||
                            item?.supplier_name_snapshot ||
                            "Supplier"}
                        </td>
                        <td className="px-3 py-4">
                          {quantity} {item?.unit || ""}
                        </td>
                        <td className="px-3 py-4">
                          {formatFullCurrency(
                            item?.unitPrice ?? item?.unit_price ?? 0,
                          )}
                        </td>
                        <td className="px-3 py-4 font-extrabold text-emerald-400">
                          {formatFullCurrency(
                            item?.lineTotal ?? item?.line_total ?? 0,
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
          <h4 className="text-lg font-extrabold text-white">
            Additional Charges
          </h4>

          {meta.charges.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">
              No additional charges.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {meta.charges.map((charge, chargeIndex) => {
                const amount =
                  charge?.lineTotal ??
                  charge?.line_total ??
                  Number(charge?.quantity || 1) *
                    Number(charge?.unitPrice ?? charge?.unit_price ?? 0);

                return (
                  <div
                    key={charge?.id || `${reportId}-charge-${chargeIndex}`}
                    className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                  >
                    <div className="flex justify-between gap-4">
                      <div>
                        <p className="font-extrabold text-white">
                          {charge?.chargeName ||
                            charge?.charge_name ||
                            "Additional Charge"}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {charge?.description ||
                            charge?.chargeType ||
                            charge?.charge_type ||
                            "Project charge"}
                        </p>
                      </div>
                      <p className="font-extrabold text-amber-400">
                        {formatFullCurrency(amount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {(meta.companyNote || meta.clientNote) && (
          <div className="grid gap-4 md:grid-cols-2">
            {meta.companyNote && (
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-bold uppercase text-amber-400">
                  Company Note
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {meta.companyNote}
                </p>
              </div>
            )}

            {meta.clientNote && (
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-bold uppercase text-blue-400">
                  Client Note
                </p>
                <p className="mt-2 text-sm text-slate-300">{meta.clientNote}</p>
              </div>
            )}
          </div>
        )}

        {["sent", "pending"].includes(meta.status) && (
          <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5">
            <h4 className="font-extrabold text-white">Client Decision</h4>
            <p className="mt-1 text-sm text-slate-400">
              Accept the final material budget before using the Payments page.
            </p>

            <textarea
              rows="3"
              value={notes[reportId] || ""}
              onChange={(event) =>
                setNotes((previous) => ({
                  ...previous,
                  [reportId]: event.target.value,
                }))
              }
              placeholder="Optional acceptance note. Rejection requires a reason."
              className="mt-4 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
            />

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={action.loading}
                onClick={() => decideReport(report, "accepted")}
                className="rounded-xl bg-emerald-500 px-5 py-3 font-extrabold text-black hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {action.loading ? "Processing..." : "Accept Budget Report"}
              </button>

              <button
                type="button"
                disabled={
                  action.loading || !String(notes[reportId] || "").trim()
                }
                onClick={() => decideReport(report, "rejected")}
                className="rounded-xl bg-red-500 px-5 py-3 font-extrabold text-white hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reject Budget Report
              </button>
            </div>
          </div>
        )}

        {meta.status === "accepted" && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
            <p className="font-extrabold">Material Budget Report Accepted</p>
            <p className="mt-1 text-sm text-slate-300">
              Payment for this project is available from the Payments page.
            </p>
          </div>
        )}

        {meta.status === "rejected" && (
          <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <p className="font-extrabold">Material Budget Report Rejected</p>
          </div>
        )}

        {action.text && (
          <div
            className={`rounded-2xl border p-4 text-sm font-bold ${
              action.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {action.text}
          </div>
        )}

        <button
          type="button"
          onClick={() => downloadMaterialBudgetReportPdf(report)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
        >
          <Download size={18} />
          Download Report (PDF)
        </button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-white">
            Material Budget Reports
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Reports are organised project by project. Select a project to view
            the complete material budget report.
          </p>
        </div>

        {safeReports.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
            No material budget reports have been sent to you yet.
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {safeReports.map((report, reportIndex) => {
              const meta = getMaterialReportMeta(report);

              return (
                <button
                  key={report?.id || `budget-report-${reportIndex}`}
                  type="button"
                  onClick={() => setSelectedReport(report)}
                  className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-0.5 hover:border-amber-500/60"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                        Project #{meta.projectId}
                      </p>
                      <h3 className="mt-2 text-xl font-extrabold text-white">
                        {meta.projectTitle}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Company:{" "}
                        <span className="font-bold text-slate-200">
                          {meta.companyName}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        Supervisor:{" "}
                        <span className="font-bold text-slate-200">
                          {meta.supervisorName}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`h-fit w-fit rounded-full border px-3 py-1.5 text-xs font-extrabold uppercase ${
                        meta.status === "accepted"
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : meta.status === "rejected"
                            ? "border-red-500/30 bg-red-500/10 text-red-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {meta.status.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                    <div>
                      <p className="text-xs text-slate-500">Final Budget</p>
                      <p className="mt-1 font-extrabold text-white">
                        {formatFullCurrency(meta.totalAmount)}
                      </p>
                    </div>

                    <span className="text-sm font-extrabold text-amber-400 transition group-hover:text-amber-300">
                      View Full Report →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {safeDocuments.length > 0 && (
        <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <h2 className="text-xl font-extrabold text-white">
            Other Project Documents
          </h2>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {safeDocuments.map((documentItem) => (
              <div
                key={documentItem.id}
                className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4"
              >
                <p className="font-extrabold text-white">
                  {documentItem.title}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {documentItem.project}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {documentItem.type} • {documentItem.date}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {selectedReport && (
        <Modal
          title={`Material Budget Report - ${getMaterialReportMeta(selectedReport).projectTitle}`}
          close={() => setSelectedReport(null)}
        >
          {renderReportDetails(selectedReport)}
        </Modal>
      )}
    </div>
  );
}

function ProjectRequestForm({
  company,
  form,
  updateField,
  onPhotoUpload,
  onRemovePhoto,
  onSubmit,
  onCancel,
}) {
  return (
    <form onSubmit={onSubmit}>
      <p className="mb-5 text-slate-300">
        Request project from{" "}
        <span className="font-bold text-amber-400">{company.name}</span>
      </p>

      <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
        You do not need to enter a budget now. First submit your site details.
        The construction company will inspect the land, coordinate materials and
        labor, then send you a quotation for approval.
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <InputField
          label="Project Title"
          value={form.title}
          onChange={(value) => updateField("title", value)}
          placeholder="Example: New house construction"
          required
        />

        <InputField
          label="Project Location"
          value={form.location}
          onChange={(value) => updateField("location", value)}
          placeholder="Example: Colombo"
          required
        />

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Project Type
          </label>
          <select
            value={form.type}
            onChange={(event) => updateField("type", event.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
            required
          >
            <option value="">Select project type</option>
            <option value="House Construction">House Construction</option>
            <option value="Commercial Building">Commercial Building</option>
            <option value="Renovation">Renovation</option>
            <option value="Interior Work">Interior Work</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <InputField
          label="Land / Site Size"
          value={form.siteSize}
          onChange={(value) => updateField("siteSize", value)}
          placeholder="Example: 10 perches / 2500 sqft"
        />

        <InputField
          label="Number of Floors"
          value={form.numberOfFloors}
          onChange={(value) => updateField("numberOfFloors", value)}
          placeholder="Example: 2 floors"
        />

        <InputField
          label="Expected Start Date"
          type="date"
          value={form.startDate}
          onChange={(value) => updateField("startDate", value)}
          icon={CalendarDays}
        />

        <div className="md:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Project Description
          </label>
          <textarea
            rows="5"
            value={form.description}
            onChange={(event) => updateField("description", event.target.value)}
            placeholder="Describe the building, land condition, expected work, current site situation, access road, water/electricity availability, etc."
            className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
            required
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Special Requirements
          </label>
          <textarea
            rows="4"
            value={form.specialRequirements}
            onChange={(event) =>
              updateField("specialRequirements", event.target.value)
            }
            placeholder="Example: Need modern design, parking area, boundary wall, rooftop, specific materials, etc."
            className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Upload Site Photos
          </label>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-700 bg-slate-950 p-6 text-center transition hover:border-amber-500">
            <ImagePlus size={34} className="text-amber-400" />
            <p className="mt-3 font-bold">Upload photos of your land/site</p>
            <p className="mt-1 text-sm text-slate-400">
              Maximum 10 photos. Add land, road access, current building, or
              surrounding area photos.
            </p>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={onPhotoUpload}
              className="hidden"
            />
          </label>

          {form.photos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5">
              {form.photos.map((photo) => (
                <div key={photo.id} className="relative">
                  <img
                    src={photo.url}
                    alt={photo.name}
                    className="h-28 w-full rounded-xl object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(photo.id)}
                    className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-700 px-5 py-3 font-bold text-slate-300 transition hover:border-red-400 hover:text-red-300"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
        >
          Send Site Details
          <Send size={18} />
        </button>
      </div>
    </form>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  icon: Icon,
  wrapperClassName = "",
}) {
  return (
    <div className={wrapperClassName}>
      <label className="mb-2 block text-sm font-semibold text-slate-300">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />
        )}
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border border-slate-700 bg-slate-950 py-3 text-sm text-white outline-none transition focus:border-amber-500 ${
            Icon ? "pl-11 pr-4" : "px-4"
          }`}
          required={required}
        />
      </div>
    </div>
  );
}

function ProjectDetails({ project, openChat }) {
  let stagesList = [];
  try {
    stagesList =
      typeof project.suggested_project_stages === "string"
        ? JSON.parse(project.suggested_project_stages)
        : project.suggested_project_stages || [];
  } catch {
    stagesList = [];
  }

  if (!Array.isArray(stagesList) || stagesList.length === 0) {
    stagesList = [
      "Site Clearing",
      "Foundation",
      "Boundary / Fence",
      "Structure",
      "Roofing",
      "Plumbing & Electrical",
      "Finishing",
      "Final Inspection",
    ];
  }

  let stageProgress = {};
  try {
    if (project.latest_progress_payload) {
      const parsed =
        typeof project.latest_progress_payload === "string"
          ? JSON.parse(project.latest_progress_payload)
          : project.latest_progress_payload;
      if (parsed?.stageProgress) {
        stageProgress = parsed.stageProgress;
      }
    }
  } catch {
    stageProgress = {};
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
        <h3 className="text-3xl font-extrabold text-white">
          {project.projectName}
        </h3>
        <p className="mt-2 font-bold text-amber-400">{project.companyName}</p>
        <p className="mt-4 leading-7 text-slate-300">{project.description}</p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <p className="text-slate-300">Location: {project.location}</p>
          <p className="text-slate-300">Type: {project.projectType}</p>
          <p className="text-slate-300">
            Current Active Stage:{" "}
            <span className="font-extrabold text-amber-300">
              {project.currentStage}
            </span>
          </p>
          <p className="text-slate-300">Status: {project.status}</p>
          <p className="text-slate-300">Start Date: {project.startDate}</p>
          <p className="text-slate-300">
            Expected End: {project.expectedEndDate}
          </p>
          <p className="text-slate-300">
            Budget: LKR {Number(project.budget || 0).toLocaleString()}
          </p>
          <p className="text-slate-300">
            Pending: LKR {Number(project.pendingAmount || 0).toLocaleString()}
          </p>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-slate-400 font-semibold">Overall Progress</span>
            <span className="font-extrabold text-amber-400">
              {project.progress}%
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{ width: `${Math.min(project.progress, 100)}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => openChat(project)}
          className="mt-6 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
        >
          Message Company
        </button>
      </div>

      <div className="space-y-4">
        <h4 className="text-sm font-extrabold uppercase tracking-wider text-amber-400">
          Construction Stages Breakdown
        </h4>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stagesList.map((stageName, idx) => {
            const percent = Number(stageProgress[stageName] ?? 0);
            const isCompleted = percent === 100;
            const isInProgress = percent > 0 && percent < 100;

            return (
              <div
                key={stageName}
                className={`rounded-2xl border p-5 transition ${
                  isCompleted
                    ? "border-emerald-500/30 bg-emerald-500/[0.05]"
                    : isInProgress
                      ? "border-amber-500/40 bg-amber-500/[0.08]"
                      : "border-slate-800 bg-[#0B1120]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-400">
                    Stage {idx + 1}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      isCompleted
                        ? "bg-emerald-500/20 text-emerald-300"
                        : isInProgress
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {percent}%
                  </span>
                </div>

                <h4 className="mt-3 font-extrabold text-white text-base truncate" title={stageName}>
                  {stageName}
                </h4>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isCompleted ? "bg-emerald-400" : "bg-amber-500"
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <p className="mt-3 text-xs text-slate-400">
                  {isCompleted
                    ? "Completed"
                    : isInProgress
                      ? "In Progress"
                      : "Pending"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
      {/* 2. Latest Site Labor Attendance Section */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              👥
            </span>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Latest Site Labor Attendance
            </h4>
          </div>
          <span className="text-xs text-slate-400">
            {project.latestLabor?.attendanceDate ||
              project.attendanceDate ||
              new Date().toLocaleDateString("en-GB")}
          </span>
        </div>

{(() => {
          let labor = project.latestLabor || project.labor || null;

          if (!labor && project.latest_progress_payload) {
            try {
              const parsed =
                typeof project.latest_progress_payload === "string"
                  ? JSON.parse(project.latest_progress_payload)
                  : project.latest_progress_payload;
              if (parsed?.labor) labor = parsed.labor;
            } catch {
              labor = null;
            }
          }

          // Cache / LocalStorage fallback (if same browser)
          if (!labor && (project.id || project.requestId)) {
            try {
              const targetId = project.id || project.requestId;
              const cached =
                localStorage.getItem(`sitevision_labor_proj_${targetId}`) ||
                localStorage.getItem(`sitevision_labor_proj_${project.requestId}`);
              if (cached) labor = JSON.parse(cached);
            } catch {
              labor = null;
            }
          }

          const totalWorkers = Number(labor?.totalWorkers ?? project.totalWorkers ?? 0);
          const presentWorkers = Number(labor?.presentWorkers ?? project.presentWorkers ?? 0);
          const absentWorkers = Number(labor?.absentWorkers ?? project.absentWorkers ?? 0);
          const overtimeHours = Number(labor?.overtimeHours ?? project.overtimeHours ?? 0);
          const laborNote = labor?.note || labor?.laborNote || project.laborNote || "";

          if (totalWorkers === 0 && presentWorkers === 0) {
            return (
              <p className="mt-4 text-xs text-slate-500">
                No site labor attendance has been submitted by the supervisor yet today.
              </p>
            );
          }

          return (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
                  <p className="text-[11px] font-bold text-slate-400">Total Workforce</p>
                  <p className="mt-1 text-xl font-black text-white">{totalWorkers}</p>
                </div>
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center">
                  <p className="text-[11px] font-bold text-emerald-300">Present on Site</p>
                  <p className="mt-1 text-xl font-black text-emerald-400">{presentWorkers}</p>
                </div>
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center">
                  <p className="text-[11px] font-bold text-red-300">Absent</p>
                  <p className="mt-1 text-xl font-black text-red-400">{absentWorkers}</p>
                </div>
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-center">
                  <p className="text-[11px] font-bold text-amber-300">Overtime</p>
                  <p className="mt-1 text-xl font-black text-amber-400">{overtimeHours} hrs</p>
                </div>
              </div>

              {laborNote && (
                <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
                  <p className="text-[11px] font-bold text-slate-400">Supervisor Note:</p>
                  <p className="mt-1 text-xs text-slate-300">{laborNote}</p>
                </div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
    
  );
  
}

function RequestDetails({
  request,
  openChat,
  onAcceptQuotation,
  onRejectQuotation,
}) {
  const hasQuotation = Boolean(request.quotationId);
  const canAcceptQuotation =
    hasQuotation &&
    String(request.quotationStatus || "").toLowerCase() === "sent";

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-2xl font-extrabold text-white">
              {request.title}
            </h3>
            <p className="mt-2 text-amber-400">{request.companyName}</p>
          </div>
          <RequestStatusBadge status={request.status} />
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <p className="text-slate-300">Location: {request.location}</p>
          <p className="text-slate-300">Project Type: {request.type}</p>
          <p className="text-slate-300">Site Size: {request.siteSize}</p>
          <p className="text-slate-300">
            Number of Floors: {request.numberOfFloors}
          </p>
          <p className="text-slate-300">Start Date: {request.startDate}</p>
          <p className="text-slate-300">Requested: {request.createdAt}</p>
        </div>

        <p className="mt-5 leading-7 text-slate-300">
          {request.description || "No description provided."}
        </p>

        {request.specialRequirements && (
          <div className="mt-5 rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
            <p className="text-sm font-bold text-amber-400">
              Special Requirements
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {request.specialRequirements}
            </p>
          </div>
        )}

        {isChatAllowed(request.status) && (
          <button
            type="button"
            onClick={() => openChat(request)}
            className="mt-6 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
          >
            Message Company
          </button>
        )}
      </div>

      {hasQuotation && (
        <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-6">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
                Quotation
              </p>
              <h3 className="mt-2 text-2xl font-extrabold text-white">
                {request.quotationTitle || "Project Quotation"}
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Status:{" "}
                {formatRequestStatus(request.status, request.quotationStatus)}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-950/70 px-5 py-4 text-right">
              <p className="text-xs text-slate-500">Total Amount</p>
              <p className="text-2xl font-extrabold text-white">
                {formatFullCurrency(request.quotationTotal)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs text-slate-500">Material</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(request.materialCost)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs text-slate-500">Labor</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(request.laborCost)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs text-slate-500">Transport</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(request.transportCost)}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <p className="text-xs text-slate-500">Other</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(request.otherCost)}
              </p>
            </div>
          </div>

          {request.quotationNote && (
            <p className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-sm leading-6 text-slate-300">
              {request.quotationNote}
            </p>
          )}

          {canAcceptQuotation && (
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onAcceptQuotation(request.quotationId)}
                className="rounded-xl bg-emerald-500 px-5 py-3 font-extrabold text-black transition hover:bg-emerald-400"
              >
                Accept Quotation & Start Project
              </button>
              <button
                type="button"
                onClick={() => onRejectQuotation(request.quotationId)}
                className="rounded-xl bg-red-500 px-5 py-3 font-extrabold text-white transition hover:bg-red-400"
              >
                Reject Quotation
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PaymentForm({ project, form, status, updateField, onSubmit }) {
  const pendingAmount = Number(project.pendingAmount || 0);
  const paidAmount = Number(project.paidAmount || 0);
  const paymentAmount = Number(form.amount || 0);
  const percentages = [25, 50, 75, 100];

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-slate-300">
        Paying for:{" "}
        <span className="text-amber-400">{project.projectName}</span>
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
            Total Budget
          </p>
          <p className="mt-2 whitespace-nowrap text-lg font-extrabold text-white">
            {formatFullCurrency(project.budget)}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
            Paid
          </p>
          <p className="mt-2 whitespace-nowrap text-lg font-extrabold text-white">
            {formatFullCurrency(paidAmount)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Pending
          </p>
          <p className="mt-2 whitespace-nowrap text-lg font-extrabold text-white">
            {formatFullCurrency(pendingAmount)}
          </p>
        </div>
      </div>

      <InputField
        label="Card Holder"
        value={form.cardHolder}
        onChange={(value) => updateField("cardHolder", value)}
        placeholder="Card holder name"
        required
      />

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-300">
          Card Number
        </label>
        <input
          type="text"
          inputMode="numeric"
          value={form.cardNumber}
          onChange={(event) => updateField("cardNumber", event.target.value)}
          placeholder="0000 0000 0000 0000"
          maxLength={19}
          required
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
        />
        <p className="mt-1 text-xs text-slate-500">
          Card number auto-formats into 4 digit groups.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            Expiry
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={form.expiryDate}
            onChange={(event) => updateField("expiryDate", event.target.value)}
            placeholder="MM/YY"
            maxLength={5}
            required
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-300">
            CVV
          </label>
          <input
            type="password"
            inputMode="numeric"
            value={form.cvv}
            onChange={(event) => updateField("cvv", event.target.value)}
            placeholder="123"
            maxLength={4}
            required
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-3 block text-sm font-semibold text-slate-300">
          Select payment percentage from pending amount
        </label>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {percentages.map((percentage) => {
            const calculatedAmount =
              Math.round(((pendingAmount * percentage) / 100) * 100) / 100;

            return (
              <button
                key={percentage}
                type="button"
                onClick={() => updateField("percentage", String(percentage))}
                disabled={pendingAmount <= 0}
                className={`rounded-2xl border px-4 py-3 text-left transition ${
                  String(form.percentage) === String(percentage)
                    ? "border-amber-500 bg-amber-500 text-black"
                    : "border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-500 hover:text-amber-400"
                } ${pendingAmount <= 0 ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <p className="text-lg font-extrabold">{percentage}%</p>
                <p className="mt-1 text-xs font-semibold opacity-80">
                  {formatFullCurrency(calculatedAmount)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-slate-300">
          Amount to pay
        </label>
        <input
          type="text"
          value={formatFullCurrency(paymentAmount)}
          readOnly
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        />
        <p className="mt-2 text-sm text-slate-400">
          You selected {form.percentage || 0}% of the pending payment. Payment
          amount:{" "}
          <span className="font-bold text-amber-400">
            {formatFullCurrency(paymentAmount)}
          </span>
        </p>
      </div>

      {status && (
        <p
          className={`rounded-xl border p-3 text-sm ${
            status.toLowerCase().includes("completed")
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {status}
        </p>
      )}

      <button
        type="submit"
        disabled={pendingAmount <= 0}
        className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-extrabold transition ${
          pendingAmount <= 0
            ? "cursor-not-allowed bg-slate-700 text-slate-400"
            : "bg-amber-500 text-black hover:bg-amber-400"
        }`}
      >
        <CreditCard size={18} />
        {pendingAmount <= 0 ? "Fully Paid" : "Complete Project Payment"}
      </button>
    </form>
  );
}

function ChatPanel({
  company,
  messages,
  messageError,
  chatMessage,
  setChatMessage,
  chatImages,
  onImageUpload,
  onRemoveImage,
  onSend,
}) {
  const downloadAttachment = async (attachment) => {
    try {
      const attachmentId = attachment.id || attachment.attachment_id;

      const fileName =
        attachment.originalName ||
        attachment.original_name ||
        attachment.fileName ||
        attachment.file_name ||
        "attachment";

      if (!attachmentId) {
        alert("Attachment ID not found");
        return;
      }

      await messageAPI.downloadAttachment(attachmentId, fileName);
    } catch (error) {
      alert(error.message || "Failed to download attachment");
    }
  };

  const getAttachmentName = (attachment) => {
    return (
      attachment.originalName ||
      attachment.original_name ||
      attachment.fileName ||
      attachment.file_name ||
      "Download attachment"
    );
  };

  return (
    <div>
      <h3 className="text-xl font-extrabold text-white">
        Chat with {company.name}
      </h3>

      <div className="mt-5 max-h-80 space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        {messageError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
            {messageError}
          </p>
        )}

        {messages.length === 0 ? (
          <p className="text-slate-400">
            No messages yet. Send a message to start the conversation.
          </p>
        ) : (
          messages.map((message) => {
            const senderRole = getMessageSenderRole(message);
            const senderName =
              message.senderName ||
              message.sender_name ||
              message.full_name ||
              (senderRole === "construction_company" ? company.name : "Client");
            const body = getMessageBody(message);
            const createdAt = message.createdAt || message.created_at;
            const attachments = message.attachments || [];

            return (
              <div
                key={message.id || `${senderName}-${createdAt}`}
                className={`max-w-[85%] rounded-2xl p-4 ${
                  senderRole === "client"
                    ? "ml-auto bg-amber-500 text-black"
                    : "mr-auto bg-slate-800 text-white"
                }`}
              >
                <p className="text-xs font-bold opacity-70">{senderName}</p>

                {body && (
                  <p className="mt-2 whitespace-pre-wrap text-sm font-semibold">
                    {body}
                  </p>
                )}

                {attachments.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {attachments.map((attachment, index) => {
                      const attachmentId =
                        attachment.id || attachment.attachment_id;
                      const attachmentName = getAttachmentName(attachment);

                      return (
                        <button
                          key={attachmentId || attachmentName || index}
                          type="button"
                          onClick={() => downloadAttachment(attachment)}
                          className="flex items-center gap-2 rounded-xl bg-black/10 px-3 py-2 text-left text-xs font-bold underline"
                        >
                          <Download size={14} />
                          Download / View {attachmentName}
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-2 text-xs opacity-70">
                  {createdAt ? new Date(createdAt).toLocaleString() : "Now"}
                </p>
              </div>
            );
          })
        )}
      </div>

      {chatImages.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          {chatImages.map((image) => (
            <div key={image.id} className="relative">
              <img
                src={image.url}
                alt={image.name}
                className="h-24 w-full rounded-xl object-cover"
              />
              <button
                type="button"
                onClick={() => onRemoveImage(image.id)}
                className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={onSend} className="mt-5">
        <textarea
          value={chatMessage}
          onChange={(event) => setChatMessage(event.target.value)}
          placeholder="Type your message"
          rows="3"
          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        />

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 py-3 font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400">
            <Paperclip size={18} />
            Share Photos
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={onImageUpload}
              className="hidden"
            />
          </label>

          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
          >
            Send Message
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}

function Modal({ title, children, close }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm sm:px-4 sm:py-8">
      <div className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-[1.5rem] border border-slate-800 bg-[#0F172A] p-4 shadow-2xl shadow-black sm:rounded-[2rem] sm:p-6">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
              SiteVision
            </p>
            <h2 className="mt-2 text-2xl font-extrabold leading-tight text-white sm:text-3xl">{title}</h2>
          </div>
          <button
            type="button"
            onClick={close}
            className="rounded-xl border border-slate-700 p-2 text-slate-300 transition hover:border-red-400 hover:text-red-300"
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );

  
}

export default ClientDashboard;