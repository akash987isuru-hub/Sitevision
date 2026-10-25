const API_BASE_URL = "http://localhost:5000/api";

const getAuthHeader = () => {
  const token = localStorage.getItem("token") || localStorage.getItem("sitevision_token");

  return token
    ? {
        Authorization: `Bearer ${token}`,
      }
    : {};
};

const request = async (endpoint, options = {}) => {
  const isFormData = options.body instanceof FormData;
  const method = String(options.method || "GET").toUpperCase();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    cache: method === "GET" ? "no-store" : options.cache,
    headers: {
      Accept: "application/json",
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers || {}),
    },
  });

  let result = {};

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok) {
    throw new Error(result.error || result.message || "Request failed");
  }

  return result;
};

const createFormData = (data = {}, files = []) => {
  const formData = new FormData();

  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      formData.append(key, value);
    }
  });

  files.forEach((file) => {
    formData.append("files", file);
  });

  return formData;
};

export const authAPI = {
  register: (data) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

export const contactAPI = {
  sendMessage: (data) =>
    request("/contact", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getMessages: () =>
    request("/contact", {
      method: "GET",
      headers: getAuthHeader(),
    }),
};

export const projectRequestAPI = {
  getCompanies: () =>
    request("/project-requests/companies", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  createRequest: (data, files = []) => {
    const hasFiles = Array.isArray(files) && files.length > 0;

    return request("/project-requests", {
      method: "POST",
      headers: getAuthHeader(),
      body: hasFiles ? createFormData(data, files) : JSON.stringify(data),
    });
  },

  getClientRequests: () =>
    request("/project-requests/client", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getCompanyRequests: () =>
    request("/project-requests/company", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  updateRequestStatus: (requestId, status) =>
    request(`/project-requests/${requestId}/status`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify({ status }),
    }),

  rejectRequest: (requestId) =>
    request(`/project-requests/${requestId}/reject`, {
      method: "DELETE",
      headers: getAuthHeader(),
    }),

  confirmRequest: (requestId, note = "") =>
    request(`/project-requests/${requestId}/confirm`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify({ note }),
    }),

  getCompanyApprovals: () =>
    request("/project-requests/company/approvals", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getClientApprovals: () =>
    request("/project-requests/client/approvals", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  acceptApprovalProject: (approvalId) =>
    request(`/project-requests/approvals/${approvalId}/accept-project`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  getCompanyProjects: () =>
    request("/project-requests/company/projects", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getClientProjects: () =>
    request("/project-requests/client/projects", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getRecentUpdates: () =>
    request("/project-requests/recent-updates", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getProjectUpdates: (projectId) =>
    request(`/project-requests/projects/${projectId}/updates`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  updateProjectProgress: (data) =>
    request("/project-requests/progress", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createProgressUpdate: (data) =>
    request("/project-requests/progress", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getMaterialRequests: () =>
    request("/project-requests/materials", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  createMaterialRequest: (data) =>
    request("/project-requests/materials", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getSuppliers: () =>
    request("/project-requests/suppliers", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getReports: () =>
    request("/project-requests/reports", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getDocuments: () =>
    request("/project-requests/documents", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getApprovals: () =>
    request("/project-requests/approvals", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSafetyReports: () =>
    request("/project-requests/safety", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getLaborRecords: () =>
    request("/project-requests/labor", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getLaborSummary: () =>
    request("/project-requests/labor-summary", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  createQuotation: (requestId, data) =>
    request(`/project-requests/${requestId}/quotations`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  sendQuotation: (quotationId) =>
    request(`/project-requests/quotations/${quotationId}/send`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  getClientQuotations: () =>
    request("/project-requests/client/quotations", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getCompanyQuotations: () =>
    request("/project-requests/company/quotations", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  acceptQuotation: (quotationId) =>
    request(`/project-requests/quotations/${quotationId}/accept`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  rejectQuotation: (quotationId) =>
    request(`/project-requests/quotations/${quotationId}/reject`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),
};

export const supervisorAPI = {
  getCompanySupervisors: () =>
    request("/supervisors", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  createSupervisor: (data) =>
    request("/supervisors", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  assignSupervisorToProject: (data) =>
    request("/supervisors/assign", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  assignSupervisorToRequest: (data) =>
    request("/supervisors/assign-request", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getSupervisorProjects: () =>
    request("/supervisors/me/projects", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSupervisorSiteVisits: () =>
    request("/supervisors/me/site-visits", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSupervisorActivity: () =>
    request("/supervisors/me/activity", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  createSupervisorProgress: (data) =>
    request("/supervisors/me/progress", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createSupervisorDailyActivity: (data) =>
    request("/supervisors/me/daily-activity", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createSupervisorLabor: (data) =>
    request("/supervisors/me/labor", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createSupervisorMaterial: (data) =>
    request("/supervisors/me/materials", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createSupervisorSafety: (data) =>
    request("/supervisors/me/safety", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  completeSiteVisit: (assignmentId, data) =>
    request(`/supervisors/me/site-visits/${assignmentId}/complete`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getHardwareItems: (search = "") =>
    request(
      `/supervisors/hardware-items${
        search ? `?search=${encodeURIComponent(search)}` : ""
      }`,
      {
        method: "GET",
        headers: getAuthHeader(),
      },
    ),
};

export const paymentAPI = {
  createProjectPayment: (projectId, data) =>
    request(`/payments/projects/${projectId}/pay`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  createMaterialReportPayment: (reportId, data) =>
    request(`/payments/material-reports/${reportId}/pay`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getClientMaterialReportPayments: () =>
    request("/payments/material-reports/client", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getCompanyMaterialReportPayments: () =>
    request("/payments/material-reports/company", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSupervisorMaterialReportPayments: () =>
    request("/payments/material-reports/supervisor", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getClientPayments: () =>
    request("/payments/client", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getCompanyPayments: () =>
    request("/payments/company", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getProjectPayments: (projectId) =>
    request(`/payments/projects/${projectId}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),
};

export const messageAPI = {
  getRequestMessages: (requestId) =>
    request(`/messages/request/${requestId}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  sendRequestMessage: (requestId, message, attachments = []) =>
    request(`/messages/request/${requestId}`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify({
        message,
        attachments,
      }),
    }),

  downloadAttachment: async (
    attachmentId,
    fileName = "attachment",
  ) => {
    const response = await fetch(
      `${API_BASE_URL}/messages/attachments/${attachmentId}/download`,
      {
        method: "GET",
        headers: getAuthHeader(),
      },
    );

    if (!response.ok) {
      let errorMessage = "Failed to download attachment";

      try {
        const result = await response.json();
        errorMessage =
          result.error || result.message || errorMessage;
      } catch {
        // Ignore JSON parsing errors.
      }

      throw new Error(errorMessage);
    }

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(downloadUrl);
  },
};

export const getDashboardPath = (role) => {
  const dashboardPaths = {
    admin: "/admin/dashboard",
    client: "/client/dashboard",
    construction_company: "/company/dashboard",
    supplier: "/supplier/dashboard",
    supervisor: "/supervisor/dashboard",
  };

  return dashboardPaths[role] || "/client/dashboard";
};

export const supplierAPI = {
  getSupplierDashboard: () =>
    request("/supplier/dashboard", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getUserNotifications: () =>
    request(`/supplier/notifications?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  markNotificationRead: (notificationId) =>
    request(`/supplier/notifications/${notificationId}/read`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  markAllNotificationsRead: () =>
    request("/supplier/notifications/read-all", {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  getSupplierQuoteRequests: () =>
    request("/supplier/quote-requests", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getAvailableSuppliers: () =>
    request("/supplier/available", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  sendSiteReportToSupplier: (data) =>
    request("/supplier/quote-requests/send", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  submitSupplierQuote: (requestId, data) =>
    request(`/supplier/quote-requests/${requestId}/quote`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getCompanySupplierQuotes: () =>
    request("/supplier/company/quotes", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  acceptPrimarySupplierQuote: (quoteId) =>
    request(`/supplier/company/quotes/${quoteId}/accept-primary`, {
      method: "PATCH",
      headers: getAuthHeader(),
    }),

  getSupplierMaterialReports: () =>
    request("/supplier/material-reports", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  decideCompanyQuoteItem: (quoteItemId, data) =>
    request(
      `/supplier/company/quote-items/${quoteItemId}/decision`,
      {
        method: "PATCH",
        headers: getAuthHeader(),
        body: JSON.stringify(data),
      },
    ),

  sendClientMaterialReport: (data) =>
    request("/supplier/company/client-material-reports/send", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getCompanyClientMaterialReports: () =>
    request("/supplier/company/client-material-reports", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  sendAcceptedReportToSuppliers: (reportId, data = {}) =>
    request(
      `/supplier/company/client-material-reports/${reportId}/send-to-suppliers`,
      {
        method: "POST",
        headers: getAuthHeader(),
        body: JSON.stringify(data),
      },
    ),

  getClientMaterialReports: () =>
    request("/supplier/client/material-reports", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSupervisorMaterialReports: () =>
    request("/supplier/supervisor/material-reports", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  respondToClientMaterialReport: (reportId, data) =>
    request(
      `/supplier/client/material-reports/${reportId}/respond`,
      {
        method: "PATCH",
        headers: getAuthHeader(),
        body: JSON.stringify(data),
      },
    ),

  paySupplierOrderAdvance: (orderId, data) =>
    request(`/supplier/company/final-orders/${orderId}/pay-advance`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  paySupplierOrderBalance: (orderId, data) =>
    request(`/supplier/company/final-orders/${orderId}/pay-balance`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getSupplierFinalOrders: () =>
    request(`/supplier/final-orders?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  updateSupplierFinalOrderItemDelivery: (
    orderItemId,
    data,
  ) =>
    request(
      `/supplier/final-order-items/${orderItemId}/delivery`,
      {
        method: "PATCH",
        headers: getAuthHeader(),
        body: JSON.stringify(data),
      },
    ),

  getCompanyFinalOrders: () =>
    request(`/supplier/company/final-orders?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getSupervisorFinalOrders: () =>
    request(`/supplier/supervisor/final-orders?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  getClientFinalOrders: () =>
    request(`/supplier/client/final-orders?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  confirmSupervisorFinalOrderItem: (
    orderItemId,
    data,
  ) =>
    request(
      `/supplier/supervisor/final-order-items/${orderItemId}/confirm`,
      {
        method: "PATCH",
        headers: getAuthHeader(),
        body: JSON.stringify(data),
      },
    ),

  getCompanyMaterialShortages: () =>
    request(`/supplier/company/material-shortages?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  sendMaterialShortageToSupplier: (requestId, data) =>
    request(`/supplier/company/material-shortages/${requestId}/send`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  payMaterialShortageSupplierAdvance: (requestId) =>
    request(`/supplier/company/material-shortages/${requestId}/pay-advance`, {
      method: "POST",
      headers: getAuthHeader(),
    }),

  payMaterialShortageSupplierBalance: (requestId) =>
    request(`/supplier/company/material-shortages/${requestId}/pay-balance`, {
      method: "POST",
      headers: getAuthHeader(),
    }),

  rejectMaterialShortage: (requestId, data) =>
    request(`/supplier/company/material-shortages/${requestId}/reject`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  payMaterialShortage: (requestId, data) =>
    request(`/supplier/client/material-shortages/${requestId}/pay`, {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getSupplierMaterialShortages: () =>
    request(`/supplier/material-shortages?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  submitSupplierMaterialShortageQuote: (requestId, data) =>
    request(`/supplier/material-shortages/${requestId}/quote`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  updateSupplierMaterialShortageDelivery: (requestId, data) =>
    request(`/supplier/material-shortages/${requestId}/delivery`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getSupervisorMaterialShortages: () =>
    request(`/supplier/supervisor/material-shortages?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),

  confirmSupervisorMaterialShortage: (requestId, data) =>
    request(`/supplier/supervisor/material-shortages/${requestId}/confirm`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getClientMaterialShortages: () =>
    request(`/supplier/client/material-shortages?refresh=${Date.now()}`, {
      method: "GET",
      headers: getAuthHeader(),
    }),
};

export const issueAPI = {
  reportIssue: (data) =>
    request("/issues", {
      method: "POST",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),

  getMyIssues: () =>
    request("/issues", {
      method: "GET",
      headers: getAuthHeader(),
    }),

  adminUpdateIssue: (issueId, data) =>
    request(`/admin/issues/${issueId}`, {
      method: "PATCH",
      headers: getAuthHeader(),
      body: JSON.stringify(data),
    }),
};