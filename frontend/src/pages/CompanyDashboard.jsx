// SITEVISION COMPANY DASHBOARD - SUPPLIER PAYMENT CARD + MM/YY INPUT FIX 2026-08-19
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  AlertCircle,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  CloudSun,
  FileText,
  Hammer,
  ImagePlus,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Menu,
  PackageCheck,
  Plus,
  RefreshCcw,
  Search,
  Send,
  Trash2,
  ShieldCheck,
  Truck,
  UserCheck,
  X,
} from "lucide-react";
import {
  projectRequestAPI,
  messageAPI,
  paymentAPI,
  supervisorAPI,
  supplierAPI,
} from "../services/api";
import dashImgOne from "../assets/dash-img-1.jpg";

const moduleInfo = {
  dashboard: [
    "Project Dashboard",
    "Live overview of your construction company workspace.",
  ],
  supplierQuotes: [
    "Supplier Quotations",
    "Compare supplier prices, select material items, and build the final material report.",
  ],
  deliveries: [
    "Supplier Deliveries",
    "Track project-wise supplier payments, material delivery, and supervisor verification.",
  ],
  projects: [
    "Projects",
    "Manage active projects, stages, budget, and progress.",
  ],
  revenue: [
    "Revenue",
    "Track received payments, project-wise pending amounts, and payment history.",
  ],
  supervisors: [
    "Supervisors",
    "Manage supervisors, site visits, active-project assignments, and supervisor material shortage requests.",
  ],
  requests: [
    "Client Requests",
    "Review, accept, reject, and message client project requests.",
  ],
  materials: [
    "Material Shortage Requests",
    "Review supervisor shortage requests, send them to suppliers, and track delivery verification.",
  ],
  suppliers: ["Suppliers", "Find hardware stores and supplier contacts."],
  reports: [
    "Reports & Analytics",
    "View budget, project, delay, and performance reports.",
  ],
  documents: [
    "Documents",
    "Project agreements, quotations, receipts, and reports.",
  ],
  labor: [
    "Labor Attendance",
    "View worker attendance, daily labor availability, and site summaries.",
  ],
  safety: [
    "Safety & Quality",
    "Safety checks, quality reports, and issue alerts.",
  ],
  
  issues: [
  "Support & Issues",
  "Report platform problems to the Administrator and track their resolution status.",
],
};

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

const getArrayData = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const formatCurrency = (value) => {
  if (!value) return "Not specified";
  return `LKR ${Number(value).toLocaleString()}`;
};

const getCurrencyNumber = (value) =>
  Number(String(value || 0).replace(/[^\d.]/g, "")) || 0;

const formatFullCurrency = (value) =>
  `LKR ${Number(value || 0).toLocaleString()}`;

const formatCompactCurrency = (value) => {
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
};

const getProjectPaymentKey = (project) =>
  String(
    project?.requestId ||
      project?.request_id ||
      project?.raw?.requestId ||
      project?.raw?.request_id ||
      project?.raw?.project_request_id ||
      project?.id ||
      project?.project_id ||
      "",
  );

const mergeRequestSiteVisitAssignment = (request, supervisors = []) => {
  const assignedSupervisorId =
    request?.assignedSiteVisitSupervisorId ||
    request?.assigned_site_visit_supervisor_id ||
    request?.siteVisitSupervisorId ||
    request?.site_visit_supervisor_id ||
    null;

  const supervisorFromList = supervisors.find(
    (supervisor) => String(supervisor.id) === String(assignedSupervisorId),
  );

  const assignedSupervisorName =
    request?.assignedSiteVisitSupervisorName ||
    request?.assigned_site_visit_supervisor_name ||
    request?.siteVisitSupervisorName ||
    request?.site_visit_supervisor_name ||
    supervisorFromList?.name ||
    "";

  const assignedSupervisorEmail =
    request?.assignedSiteVisitSupervisorEmail ||
    request?.assigned_site_visit_supervisor_email ||
    request?.siteVisitSupervisorEmail ||
    request?.site_visit_supervisor_email ||
    supervisorFromList?.email ||
    "";

  return {
    ...request,
    assignedSiteVisitSupervisorId: assignedSupervisorId,
    assignedSiteVisitSupervisorName: assignedSupervisorName,
    assignedSiteVisitSupervisorEmail: assignedSupervisorEmail,
  };
};

const normalizeSupervisorRecord = (supervisor) => ({
  id:
    supervisor.id ||
    supervisor.supervisorId ||
    supervisor.supervisor_id ||
    supervisor.user_id ||
    "",
  userId: supervisor.userId || supervisor.user_id || null,
  companyId: supervisor.companyId || supervisor.company_id || null,
  name:
    supervisor.name ||
    supervisor.fullName ||
    supervisor.full_name ||
    supervisor.supervisorName ||
    supervisor.supervisor_name ||
    "Supervisor",
  email:
    supervisor.email ||
    supervisor.supervisorEmail ||
    supervisor.supervisor_email ||
    "",
  status: supervisor.status || "active",
  assignedProjectsCount:
    supervisor.assignedProjectsCount || supervisor.assigned_projects_count || 0,
  raw: supervisor,
});

const mergeProjectSupervisorAssignment = (project, supervisors = []) => {
  const assignedSupervisorId =
    project?.assignedSupervisorId ||
    project?.assigned_supervisor_id ||
    project?.supervisorId ||
    project?.supervisor_id ||
    null;

  const supervisorFromList = supervisors.find(
    (supervisor) => String(supervisor.id) === String(assignedSupervisorId),
  );

  const assignedSupervisorName =
    project?.assignedSupervisorName ||
    project?.assigned_supervisor_name ||
    project?.supervisorName ||
    project?.supervisor_name ||
    supervisorFromList?.name ||
    "";

  const assignedSupervisorEmail =
    project?.assignedSupervisorEmail ||
    project?.assigned_supervisor_email ||
    project?.supervisorEmail ||
    project?.supervisor_email ||
    supervisorFromList?.email ||
    "";

  return {
    ...project,
    assignedSupervisorId,
    assignedSupervisorName,
    assignedSupervisorEmail,
    supervisorId: assignedSupervisorId,
    supervisorName: assignedSupervisorName,
    supervisorEmail: assignedSupervisorEmail,
  };
};

const normalizeStatus = (value) =>
  String(value || "pending")
    .trim()
    .toLowerCase();

const parseStages = (value) => {
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const isCompletedProject = (project) => {
  const status = String(project?.status || "")
    .trim()
    .toLowerCase();
  const stage = String(project?.stage || "")
    .trim()
    .toLowerCase();
  const progress = Number(project?.progress || 0);

  return (
    ["completed", "complete", "done", "finished"].includes(status) ||
    stage.includes("completed") ||
    progress >= 100
  );
};

const normalizeStageMaterials = (materials = []) => {
  if (!Array.isArray(materials)) return [];

  return materials.map((item) => ({
    id: item.id,
    assignmentId: item.assignmentId || item.assignment_id,
    requestId: item.requestId || item.request_id,
    stageOrder: Number(item.stageOrder || item.stage_order || 0),
    stageName: item.stageName || item.stage_name || "",
    noMaterialRequired:
      Boolean(item.noMaterialRequired) || Boolean(item.no_material_required),
    hardwareItemId: item.hardwareItemId || item.hardware_item_id,
    itemName:
      item.itemName || item.item_name || item.item_name_snapshot || "Material",
    quantity: item.quantity,
    unit: item.unit,
    description: item.description || "",
  }));
};

const normalizeRequest = (request) => ({
  id: request.id || request.request_id || request.project_request_id,

  title:
    request.title ||
    request.projectTitle ||
    request.project_title ||
    request.name ||
    "Untitled Request",

  clientName:
    request.clientName ||
    request.client_name ||
    request.clientFullName ||
    request.client_full_name ||
    request.fullName ||
    request.full_name ||
    request.client_email ||
    "Unknown Client",

  clientEmail: request.clientEmail || request.client_email || "",
  clientPhone: request.clientPhone || request.client_phone || "",

  location: request.location || request.project_location || "",

  projectType:
    request.projectType ||
    request.project_type ||
    request.type ||
    "Not specified",

  siteSize: request.siteSize || request.site_size || "Not specified",

  numberOfFloors:
    request.numberOfFloors || request.number_of_floors || "Not specified",

  specialRequirements:
    request.specialRequirements || request.special_requirements || "",

  budget: request.budget || request.estimated_budget || request.project_budget,

  paidAmount: Number(request.paidAmount ?? request.paid_amount ?? 0),
  paymentCount: Number(request.paymentCount ?? request.payment_count ?? 0),
  paymentPlan: request.paymentPlan || request.payment_plan || "",
  paymentStatus: request.paymentStatus || request.payment_status || "",
  paymentTotalAmount: Number(
    request.paymentTotalAmount ?? request.payment_total_amount ?? 0,
  ),
  paymentRemainingAmount: Number(
    request.paymentRemainingAmount ?? request.payment_remaining_amount ?? 0,
  ),
  approvalStatus: normalizeStatus(
    request.approvalStatus || request.approval_status || "not_started",
  ),

  status: normalizeStatus(request.status),
  visitStatus: normalizeStatus(request.visitStatus || request.visit_status),

  description: request.description || request.project_description || "",

  expectedStartDate:
    request.expectedStartDate ||
    request.expected_start_date ||
    request.start_date ||
    "",

  expectedEndDate:
    request.expectedEndDate ||
    request.expected_end_date ||
    request.end_date ||
    "",

  quotationId: request.quotationId || request.quotation_id || null,

  quotationTitle:
    request.quotationTitle || request.quotation_title || "Project Quotation",

  quotationStatus: request.quotationStatus || request.quotation_status || "",

  quotationTotal:
    request.quotationTotal ||
    request.quotation_total ||
    request.totalAmount ||
    request.total_amount ||
    0,

  materialCost: request.materialCost || request.material_cost || 0,
  laborCost: request.laborCost || request.labor_cost || 0,
  transportCost: request.transportCost || request.transport_cost || 0,
  otherCost: request.otherCost || request.other_cost || 0,

  quotationNote: request.quotationNote || request.quotation_note || "",

  assignedSiteVisitSupervisorId:
    request.assignedSiteVisitSupervisorId ||
    request.assigned_site_visit_supervisor_id ||
    request.siteVisitSupervisorId ||
    request.site_visit_supervisor_id ||
    null,

  assignedSiteVisitSupervisorName:
    request.assignedSiteVisitSupervisorName ||
    request.assigned_site_visit_supervisor_name ||
    request.siteVisitSupervisorName ||
    request.site_visit_supervisor_name ||
    "",

  assignedSiteVisitSupervisorEmail:
    request.assignedSiteVisitSupervisorEmail ||
    request.assigned_site_visit_supervisor_email ||
    request.siteVisitSupervisorEmail ||
    request.site_visit_supervisor_email ||
    "",

  siteVisitAssignmentId:
    request.siteVisitAssignmentId || request.site_visit_assignment_id || null,

  siteVisitAssignmentStatus:
    request.siteVisitAssignmentStatus ||
    request.site_visit_assignment_status ||
    "",

  siteVisitNote: request.siteVisitNote || request.site_visit_note || "",

  siteVisitedAt: request.siteVisitedAt || request.site_visited_at || "",

  siteVisitAssignedAt:
    request.siteVisitAssignedAt || request.site_visit_assigned_at || "",

  siteVisitSupervisorId:
    request.siteVisitSupervisorId || request.site_visit_supervisor_id || null,

  siteVisitSupervisorName:
    request.siteVisitSupervisorName ||
    request.site_visit_supervisor_name ||
    request.assignedSiteVisitSupervisorName ||
    request.assigned_site_visit_supervisor_name ||
    "",

  siteVisitSupervisorEmail:
    request.siteVisitSupervisorEmail ||
    request.site_visit_supervisor_email ||
    request.assignedSiteVisitSupervisorEmail ||
    request.assigned_site_visit_supervisor_email ||
    "",

  suggestedProjectStages: parseStages(
    request.suggestedProjectStages || request.suggested_project_stages,
  ),

  stageMaterials: normalizeStageMaterials(
    request.stageMaterials || request.stage_materials || [],
  ),

  createdAt: request.createdAt || request.created_at || "",
  raw: request,
});

const normalizeProject = (project) => ({
  id: project.id || project.project_id,
  requestId:
    project.requestId ||
    project.request_id ||
    project.projectRequestId ||
    project.project_request_id ||
    null,
  approvalId: project.approvalId || project.approval_id || null,
  name:
    project.name ||
    project.projectName ||
    project.project_name ||
    project.title ||
    project.project_title ||
    "Untitled Project",
  client:
    project.client ||
    project.clientName ||
    project.client_name ||
    project.clientFullName ||
    project.client_full_name ||
    "Unknown Client",
  location: project.location || project.project_location || "",
  progress: Number(project.progress || project.progress_percentage || 0),
  status: project.status || project.project_status || "Active",
  stage: project.stage || project.current_stage || "Not updated",
  budget:
    project.budget || project.total_budget || project.estimated_budget || 0,
  paidAmount: Number(project.paidAmount || project.paid_amount || 0),
  pendingAmount:
    project.pendingAmount || project.pending_amount || project.remaining_amount,
  assignedSupervisorId:
    project.assignedSupervisorId ||
    project.assigned_supervisor_id ||
    project.supervisorId ||
    project.supervisor_id ||
    null,
  assignedSupervisorName:
    project.assignedSupervisorName ||
    project.assigned_supervisor_name ||
    project.supervisorName ||
    project.supervisor_name ||
    project.supervisor ||
    "",
  assignedSupervisorEmail:
    project.assignedSupervisorEmail ||
    project.assigned_supervisor_email ||
    project.supervisorEmail ||
    project.supervisor_email ||
    "",
  suggested_project_stages:
    project.suggested_project_stages ||
    project.suggestedProjectStages ||
    project.raw?.suggested_project_stages ||
    "[]",
  latest_progress_payload:
    project.latest_progress_payload ||
    project.latestProgressPayload ||
    project.raw?.latest_progress_payload ||
    null,

 // INGA REPLACE PANNUNGA (Inside normalizeProject function)
  rating: project.rating || project.client_rating || project.clientRating || project.raw?.rating || project.raw?.client_rating || project.raw?.clientRating || null,
  client_review: project.client_review || project.clientReview || project.review || project.raw?.client_review || project.raw?.clientReview || project.raw?.review || null,  
  timeline:
    project.timeline ||
    project.deadline ||
    project.expected_end_date ||
    project.end_date ||
    "Not specified",
  createdAt: project.createdAt || project.created_at || "",
  raw: project,
});

const normalizeUpdate = (update) => ({
  id:
    update.id ||
    update.update_id ||
    `${update.project_id || "update"}-${update.created_at || Date.now()}`,
  projectId:
    update.projectId ||
    update.project_id ||
    null,
  updateType:
    update.updateType ||
    update.update_type ||
    "general",
  stage: update.stage || "",
  supervisorName:
    update.supervisorName ||
    update.supervisor_name ||
    "",
  project:
    update.project ||
    update.projectName ||
    update.project_name ||
    update.title ||
    "Project Update",
  title:
    update.updateTitle ||
    update.update_title ||
    update.title ||
    update.stage ||
    "Project update",
  description:
    update.description ||
    update.note ||
    update.message ||
    "No description available.",
  time: update.time || update.createdAt || update.created_at || "",
  status: update.status || "Updated",
  progress: Number(update.progress || update.progress_percentage || 0),
});

const normalizeNotification = (notification) => ({
  id:
    notification.id ||
    notification.notification_id ||
    `${notification.title || "notification"}-${notification.created_at || Date.now()}`,
  title: notification.title || "Notification",
  message:
    notification.message ||
    notification.description ||
    notification.title ||
    "No notification message.",
  createdAt: notification.createdAt || notification.created_at || "",
  status: notification.status || notification.type || "",
});

const normalizeAvailableSupplier = (supplier) => ({
  id: supplier.id || supplier.supplierId || supplier.supplier_id,
  title:
    supplier.companyName ||
    supplier.company_name ||
    supplier.fullName ||
    supplier.full_name ||
    supplier.name ||
    "Hardware Supplier",
  description: [
    supplier.supplierType ||
      (supplier.isCollaborated
        ? "Collaborated Supplier"
        : "Available Supplier"),
    supplier.location ? `Location: ${supplier.location}` : "",
    supplier.email ? `Email: ${supplier.email}` : "",
    supplier.phone ? `Phone: ${supplier.phone}` : "",
  ]
    .filter(Boolean)
    .join(" | "),
  status: supplier.isCollaborated ? "collaborated" : "available",
  createdAt: supplier.createdAt || supplier.created_at || "",
  supplierName:
    supplier.companyName ||
    supplier.company_name ||
    supplier.fullName ||
    supplier.full_name ||
    "",
  supplierEmail: supplier.email || "",
  location: supplier.location || supplier.companyAddress || "",
  isCollaborated: Boolean(supplier.isCollaborated),
  supplierType: supplier.supplierType || "Available Supplier",
  raw: supplier,
});

const normalizeGenericRecord = (record) => ({
  id:
    record.id ||
    record.record_id ||
    record.material_request_id ||
    record.document_id ||
    record.approval_id ||
    `${record.title || record.name || Date.now()}`,
  title:
    record.title ||
    record.name ||
    record.materialName ||
    record.material_name ||
    record.supplierName ||
    record.supplier_name ||
    record.documentName ||
    record.document_name ||
    record.reportName ||
    record.report_name ||
    record.workerName ||
    record.worker_name ||
    "Untitled Record",
  description:
    record.description ||
    record.note ||
    record.message ||
    record.status ||
    record.quantity ||
    "No details available.",
  status: record.status || "",
  createdAt: record.createdAt || record.created_at || record.date || "",
  raw: record,
});


const normalizeMaterialRequestRecord = (record) => ({
  ...normalizeGenericRecord(record),
  projectId: record.projectId || record.project_id || null,
  projectRequestId:
    record.projectRequestId || record.project_request_id || null,
  projectName:
    record.projectName ||
    record.project_name ||
    record.projectTitle ||
    record.project_title ||
    "Project",
  projectLocation:
    record.projectLocation || record.project_location || "",
  supervisorUserId:
    record.supervisorUserId || record.supervisor_user_id || null,
  supervisorName:
    record.supervisorName || record.supervisor_name || "Supervisor",
  hardwareItemId:
    record.hardwareItemId || record.hardware_item_id || null,
  supplierId: record.supplierId || record.supplier_id || null,
  supplierName:
    record.supplierName || record.supplier_name || "",
  materialName:
    record.materialName ||
    record.material_name ||
    record.material ||
    "Material",
  requestedQuantity: Number(
    record.requestedQuantity ?? record.requested_quantity ?? 0,
  ),
  quantity: record.quantity || "",
  unit: record.unit || "",
  note: record.note || "",
  companyNote: record.companyNote || record.company_note || "",
  supplierNote: record.supplierNote || record.supplier_note || "",
  shortagePaymentId:
    record.shortagePaymentId || record.shortage_payment_id || null,
  suggestedUnitPrice: Number(
    record.suggestedUnitPrice ?? record.suggested_unit_price ?? 0,
  ),
  shortageUnitPrice: Number(
    record.shortageUnitPrice ?? record.shortage_unit_price ?? 0,
  ),
  shortageTotalAmount: Number(
    record.shortageTotalAmount ?? record.shortage_total_amount ?? 0,
  ),
  paymentStatus:
    record.paymentStatus || record.payment_status || "not_requested",
  shortageTransactionRef:
    record.shortageTransactionRef || record.shortage_transaction_ref || "",
  shortagePaidAt:
    record.shortagePaidAt || record.shortage_paid_at || "",
  supplierStatus:
    record.supplierStatus || record.supplier_status || "not_sent",
  supervisorConfirmationStatus:
    record.supervisorConfirmationStatus ||
    record.supervisor_confirmation_status ||
    "waiting_for_supplier",
  supplierSentAt:
    record.supplierSentAt || record.supplier_sent_at || "",
  supplierDeliveredAt:
    record.supplierDeliveredAt || record.supplier_delivered_at || "",
  supervisorConfirmedQuantity:
    record.supervisorConfirmedQuantity ??
    record.supervisor_confirmed_quantity ??
    null,
  supervisorConfirmationNote:
    record.supervisorConfirmationNote ||
    record.supervisor_confirmation_note ||
    "",
  supervisorIssueNote:
    record.supervisorIssueNote || record.supervisor_issue_note || "",
  supervisorConfirmedAt:
    record.supervisorConfirmedAt || record.supervisor_confirmed_at || "",
  raw: record,
});

const normalizeLaborRecord = (record) => ({
  ...normalizeGenericRecord(record),
  projectId: record.projectId || record.project_id || null,
  projectName: record.projectName || record.project_name || "Project",
  projectLocation:
    record.projectLocation || record.project_location || "",
  supervisorUserId:
    record.supervisorUserId || record.supervisor_user_id || null,
  supervisorName:
    record.supervisorName || record.supervisor_name || "Supervisor",
  attendanceDate:
    record.attendanceDate || record.attendance_date || "",
  totalWorkers: Number(record.totalWorkers ?? record.total_workers ?? 0),
  presentWorkers: Number(
    record.presentWorkers ?? record.present_workers ?? 0,
  ),
  absentWorkers: Number(record.absentWorkers ?? record.absent_workers ?? 0),
  overtimeHours: Number(
    record.overtimeHours ?? record.overtime_hours ?? 0,
  ),
  note: record.note || "",
  raw: record,
});

const normalizeSafetyRecord = (record) => ({
  ...normalizeGenericRecord(record),
  projectId: record.projectId || record.project_id || null,
  projectName: record.projectName || record.project_name || "Project",
  projectLocation:
    record.projectLocation || record.project_location || "",
  supervisorUserId:
    record.supervisorUserId || record.supervisor_user_id || null,
  supervisorName:
    record.supervisorName || record.supervisor_name || "Supervisor",
  issueType: record.issueType || record.issue_type || "Safety",
  reportType: record.reportType || record.report_type || "safety",
  severity: record.severity || "medium",
  description: record.description || "",
  status: record.status || "open",
  raw: record,
});

function getLoggedInCompanyName() {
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
      const user =
        parsedValue?.user ||
        parsedValue?.data?.user ||
        parsedValue?.data ||
        parsedValue;

      const companyName =
        user?.companyName ||
        user?.company_name ||
        user?.businessName ||
        user?.business_name;

      if (companyName) return companyName;

      const fallbackName =
        user?.fullName || user?.full_name || user?.name || user?.username;

      if (fallbackName) return fallbackName;
    } catch {
      continue;
    }
  }

  return "Construction Company";
}

function getTodayLabel(date = new Date()) {
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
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

const normalizeSupplierQuoteItem = (item) => {
  const requestedQuantity = Number(
    item.requestedQuantity ?? item.requested_quantity ?? item.quantity ?? 0,
  );
  const selectedQuantity = Number(
    item.selectedQuantity ??
      item.selected_quantity ??
      (Number(item.selectedNowQuantity ?? item.selected_now_quantity ?? 0) +
        Number(item.selectedLaterQuantity ?? item.selected_later_quantity ?? 0)),
  );

  return {
    id: item.id,
    quoteId: item.quoteId || item.quote_id,
    quoteRequestId: item.quoteRequestId || item.quote_request_id,
    supplierId: item.supplierId || item.supplier_id,
    supplierName:
      item.supplierDisplayName ||
      item.supplierCompanyName ||
      item.supplier_company_name ||
      item.supplierName ||
      item.supplier_name ||
      "Supplier",
    stageMaterialId: item.stageMaterialId || item.stage_material_id,
    stageOrder: Number(item.stageOrder || item.stage_order || 0),
    stageName: item.stageName || item.stage_name || "",
    itemName:
      item.itemName || item.item_name || item.item_name_snapshot || "Material",
    requestedQuantity,
    // Compatibility properties: the simplified workflow treats the entire
    // requested quantity as one quoted quantity.
    availableNowQuantity: requestedQuantity,
    deliverLaterQuantity: 0,
    unit: item.unit || "",
    availabilityStatus: "full",
    unitPrice: Number(item.unitPrice ?? item.unit_price ?? 0),
    lineTotal: Number(
      item.lineTotal ??
        item.line_total ??
        requestedQuantity * Number(item.unitPrice ?? item.unit_price ?? 0),
    ),
    supplierNote: item.supplierNote || item.supplier_note || "",
    unavailableReason: "",
    deliveryWorkingDays: "",
    laterSupplyNote: "",
    decision: item.decision || "pending",
    decisionId: item.decisionId || item.decision_id || null,
    selectedQuantity,
    selectedNowQuantity: selectedQuantity,
    selectedLaterQuantity: 0,
    acceptedAllocatedQuantity: Number(
      item.acceptedAllocatedQuantity ?? item.accepted_allocated_quantity ?? 0,
    ),
    remainingRequiredQuantity: Number(
      item.remainingRequiredQuantity ?? item.remaining_required_quantity ?? 0,
    ),
    acceptedAllocations: Array.isArray(item.acceptedAllocations)
      ? item.acceptedAllocations
      : [],
    companyNote: item.companyNote || item.company_note || "",
    lowestPriceRecommendation:
      item.lowestPriceRecommendation || item.lowest_price_recommendation || null,
    isLowestPrice:
      item.isLowestPrice === true ||
      item.is_lowest_price === true ||
      Number(item.isLowestPrice ?? item.is_lowest_price ?? 0) === 1,
    blockedByAcceptedSupplier:
      item.blockedByAcceptedSupplier === true ||
      item.blocked_by_accepted_supplier === true ||
      Number(
        item.blockedByAcceptedSupplier ?? item.blocked_by_accepted_supplier ?? 0,
      ) === 1,
    acceptedQuoteItemId:
      item.acceptedQuoteItemId || item.accepted_quote_item_id || null,
    acceptedSupplierId:
      item.acceptedSupplierId || item.accepted_supplier_id || null,
    acceptedSupplierName:
      item.acceptedSupplierName || item.accepted_supplier_name || "",
    raw: item,
  };
};

const normalizeSupplierQuote = (quote) => {
  const quoteItems = Array.isArray(quote.quoteItems)
    ? quote.quoteItems.map(normalizeSupplierQuoteItem)
    : [];

  return {
    quoteId: quote.quoteId || quote.quote_id,
    quoteRequestId: quote.quoteRequestId || quote.quote_request_id,
    projectRequestId: quote.projectRequestId || quote.project_request_id,
    supplierId: quote.supplierId || quote.supplier_id,
    supplierName:
      quote.supplierDisplayName ||
      quote.supplierCompanyName ||
      quote.supplier_company_name ||
      quote.supplierName ||
      quote.supplier_name ||
      quote.supplierEmail ||
      "Supplier",
    title: quote.title || "Supplier Quotation",
    projectLocation: quote.projectLocation || quote.project_location || "",
    totalAmount: Number(quote.totalAmount || quote.total_amount || 0),
    quoteStatus: quote.quoteStatus || quote.quote_status || "submitted",
    submittedAt: quote.submittedAt || quote.submitted_at || "",
    quoteItems,
    groupedItems: {
      fullyAvailable: quoteItems,
      partiallyAvailable: [],
      notAvailable: [],
    },
    raw: quote,
  };
};

const createClientReportCharge = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  chargeType: "labour",
  chargeName: "",
  description: "",
  quantity: "1",
  unitDays: "1",
  unit: "days",
  unitPrice: "",
});

const normalizeClientMaterialReportItem = (item) => {
  const selectedQuantity = Number(
    item.selectedQuantity ??
      item.selected_quantity ??
      (Number(item.selectedNowQuantity ?? item.selected_now_quantity ?? 0) +
        Number(item.selectedLaterQuantity ?? item.selected_later_quantity ?? 0)),
  );

  return {
    id: item.id,
    reportId: item.reportId ?? item.report_id ?? null,
    decisionId: item.decisionId ?? item.decision_id ?? null,
    quoteId: item.quoteId ?? item.quote_id ?? null,
    quoteItemId: item.quoteItemId ?? item.quote_item_id ?? null,
    supplierId: item.supplierId ?? item.supplier_id ?? null,
    supplierName:
      item.supplierName ??
      item.supplier_name ??
      item.supplierNameSnapshot ??
      item.supplier_name_snapshot ??
      "Hardware Supplier",
    stageMaterialId: item.stageMaterialId ?? item.stage_material_id ?? null,
    stageOrder: Number(item.stageOrder ?? item.stage_order ?? 0),
    stageName: item.stageName ?? item.stage_name ?? "Construction Stage",
    itemName:
      item.itemName ??
      item.item_name ??
      item.itemNameSnapshot ??
      item.item_name_snapshot ??
      "Material Item",
    requestedQuantity: Number(
      item.requestedQuantity ?? item.requested_quantity ?? 0,
    ),
    selectedQuantity,
    selectedNowQuantity: selectedQuantity,
    selectedLaterQuantity: 0,
    unit: item.unit ?? "",
    unitPrice: Number(item.unitPrice ?? item.unit_price ?? 0),
    lineTotal: Number(item.lineTotal ?? item.line_total ?? 0),
    availabilityStatus: "full",
    deliveryWorkingDays: "",
    laterSupplyNote: "",
  };
};

const normalizeClientMaterialReport = (report) => ({
  id: report.id,
  projectRequestId: report.projectRequestId || report.project_request_id,
  title: report.title || "Material Quotation Report",
  projectTitle: report.projectTitle || report.project_title || "",
  clientName: report.clientName || report.client_name || "Client",
  supervisorUserId:
    report.supervisorUserId || report.supervisor_user_id || null,
  supervisorName:
    report.supervisorName || report.supervisor_name || "Not assigned",
  supervisorEmail: report.supervisorEmail || report.supervisor_email || "",
  materialSubtotal: Number(
    report.materialSubtotal || report.material_subtotal || 0,
  ),
  additionalChargesTotal: Number(
    report.additionalChargesTotal || report.additional_charges_total || 0,
  ),
  totalAmount: Number(report.totalAmount || report.total_amount || 0),
  estimatedWorkingDays:
    report.estimatedWorkingDays || report.estimated_working_days || "",
  companyNote: report.companyNote || report.company_note || "",
  clientNote: report.clientNote || report.client_note || "",
  status: report.status || "sent",
  revisionNumber: report.revisionNumber || report.revision_number || 1,
  sentAt: report.sentAt || report.sent_at || "",
  supervisorSentAt: report.supervisorSentAt || report.supervisor_sent_at || "",
  acceptedAt: report.acceptedAt || report.accepted_at || "",
  rejectedAt: report.rejectedAt || report.rejected_at || "",
  hasSentToSuppliers: Boolean(report.hasSentToSuppliers),
  items: Array.isArray(report.items)
    ? report.items.map(normalizeClientMaterialReportItem)
    : [],
  charges: Array.isArray(report.charges) ? report.charges : [],
  finalOrders: Array.isArray(report.finalOrders) ? report.finalOrders : [],
  raw: report,
});

const normalizeMaterialReportPaymentPlan = (plan) => ({
  id: plan.id || plan.paymentPlanId,
  paymentPlanId: plan.paymentPlanId || plan.id,
  reportId: plan.reportId || plan.report_id,
  projectRequestId: plan.projectRequestId || plan.project_request_id,
  reportTitle:
    plan.reportTitle || plan.report_title || "Material Quotation Report",
  projectTitle: plan.projectTitle || plan.project_title || "Project",
  clientName: plan.clientName || plan.client_name || "Client",
  supervisorName: plan.supervisorName || plan.supervisor_name || "Not assigned",
  paymentPlan: plan.paymentPlan || plan.planType || plan.plan_type || "full",
  installmentCount: Number(
    plan.installmentCount ||
      plan.totalInstallments ||
      plan.installment_count ||
      0,
  ),
  completedInstallments: Number(
    plan.completedInstallments || plan.completed_installments || 0,
  ),
  nextInstallmentNumber:
    plan.nextInstallmentNumber ?? plan.next_installment_number ?? null,
  totalAmount: Number(plan.totalAmount || plan.total_amount || 0),
  installmentAmount: Number(
    plan.installmentAmount || plan.installment_amount || 0,
  ),
  paidAmount: Number(plan.paidAmount || plan.paid_amount || 0),
  remainingAmount: Number(plan.remainingAmount || plan.remaining_amount || 0),
  nextDueDate: plan.nextDueDate || plan.next_due_date || null,
  paymentStatus:
    plan.paymentStatus || plan.status || plan.payment_status || "not_started",
  companyAdvanceAmount: Number(
    plan.companyAdvanceAmount || plan.company_advance_amount || 0,
  ),
  companyAdvanceRecovered: Number(
    plan.companyAdvanceRecovered || plan.company_advance_recovered || 0,
  ),
  unrecoveredCompanyAdvance: Number(
    plan.unrecoveredCompanyAdvance || plan.unrecovered_company_advance || 0,
  ),
  supplierOrderCount: Number(
    plan.supplierOrderCount || plan.supplier_order_count || 0,
  ),
  supplierOrderTotal: Number(
    plan.supplierOrderTotal || plan.supplier_order_total || 0,
  ),
  supplierPaidAmount: Number(
    plan.supplierPaidAmount || plan.supplier_paid_amount || 0,
  ),
  supplierPendingAmount: Number(
    plan.supplierPendingAmount || plan.supplier_pending_amount || 0,
  ),
  availableProcurementFunds: Number(
    plan.availableProcurementFunds || plan.available_procurement_funds || 0,
  ),
  procurementStatus:
    plan.procurementStatus ||
    plan.procurement_status ||
    "awaiting_client_payment",
  payments: Array.isArray(plan.payments) ? plan.payments : [],
  createdAt: plan.createdAt || plan.created_at || "",
  updatedAt: plan.updatedAt || plan.updated_at || "",
  raw: plan,
});

function CompanyDashboard() {
  const companyName = getLoggedInCompanyName();

  const [projectRequests, setProjectRequests] = useState([]);
  const [activeProjects, setActiveProjects] = useState([]);
  const [recentUpdates, setRecentUpdates] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadActivityKeys, setUnreadActivityKeys] = useState([]);
  const activityKnownKeysRef = useRef(new Set());
  const activityBaselineReadyRef = useRef(false);
  const [materialRequests, setMaterialRequests] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [reports, setReports] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [safetyReports, setSafetyReports] = useState([]);
  const [laborRecords, setLaborRecords] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [paymentProjectSummaries, setPaymentProjectSummaries] = useState([]);
  const [materialReportPayments, setMaterialReportPayments] = useState([]);
  const [procurementReport, setProcurementReport] = useState(null);
  const [isSavingProcurement, setIsSavingProcurement] = useState(false);

  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [isLoadingRequests, setIsLoadingRequests] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");
  const [approvingRequestId, setApprovingRequestId] = useState(null);

  const [activeModule, setActiveModule] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [activeMessageRequest, setActiveMessageRequest] = useState(null);
  const [requestMessages, setRequestMessages] = useState([]);
  const [replyMessage, setReplyMessage] = useState("");
  const [messageFiles, setMessageFiles] = useState([]);
  const [messageError, setMessageError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSupplierReport, setSelectedSupplierReport] = useState(null);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([]);
  const [supplierSendMessage, setSupplierSendMessage] = useState(
    "Please provide item-wise material quotation for this project.",
  );
  const [supplierQuotes, setSupplierQuotes] = useState([]);
  const [clientMaterialReports, setClientMaterialReports] = useState([]);
  const [supplierDeliveries, setSupplierDeliveries] = useState([]);
  const [isLoadingSupplierDeliveries, setIsLoadingSupplierDeliveries] =
    useState(true);
  const [supplierDeliveryError, setSupplierDeliveryError] = useState("");
  const [supplierQuoteStatus, setSupplierQuoteStatus] = useState({
    type: "",
    text: "",
  });
  const [clientReportForm, setClientReportForm] = useState({
    projectRequestId: "",
    supervisorUserId: "",
    title: "Material Quotation Report",
    estimatedWorkingDays: "",
    companyNote: "",
    charges: [createClientReportCharge()],
  });
  const [supplierSendStatus, setSupplierSendStatus] = useState({
    type: "",
    text: "",
  });

  const [materialForm, setMaterialForm] = useState({
    projectId: "",
    material: "",
    quantity: "",
    note: "",
  });
  const [progressForm, setProgressForm] = useState({
    projectId: "",
    supervisorId: "",
    progress: "",
    stage: "",
    note: "",
  });

  const [supervisorForm, setSupervisorForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [assignSupervisorForm, setAssignSupervisorForm] = useState({
    projectId: "",
    supervisorId: "",
  });

  const [siteVisitSupervisorSelections, setSiteVisitSupervisorSelections] =
    useState({});

  const [supervisorStatus, setSupervisorStatus] = useState({
    type: "",
    message: "",
  });

  const callProjectAPI = async (methodName, payload) => {
    const method = projectRequestAPI?.[methodName];

    if (typeof method !== "function") {
      return {
        data: [],
        missing: true,
        message: `projectRequestAPI.${methodName} is not connected yet.`,
      };
    }

    try {
      const response =
        payload === undefined ? await method() : await method(payload);
      return {
        data: response?.data ?? response ?? [],
        message: "",
        missing: false,
      };
    } catch (error) {
      return {
        data: [],
        missing: false,
        message: error.message || `${methodName} failed.`,
      };
    }
  };

  const loadSupervisors = async () => {
    try {
      if (typeof supervisorAPI?.getCompanySupervisors !== "function") {
        setSupervisors([]);
        return;
      }

      const response = await supervisorAPI.getCompanySupervisors();
      const normalizedSupervisors = getArrayData(response).map(
        normalizeSupervisorRecord,
      );

      setSupervisors(normalizedSupervisors);
      setActiveProjects((prevProjects) =>
        prevProjects.map((project) =>
          mergeProjectSupervisorAssignment(project, normalizedSupervisors),
        ),
      );
      setProjectRequests((prevRequests) =>
        prevRequests.map((request) =>
          mergeRequestSiteVisitAssignment(request, normalizedSupervisors),
        ),
      );
    } catch {
      setSupervisors([]);
    }
  };

  const loadProjectRequests = async () => {
    try {
      setIsLoadingRequests(true);
      setRequestError("");

      const response = await projectRequestAPI.getCompanyRequests();
      setProjectRequests(
        getArrayData(response)
          .map(normalizeRequest)
          .map((request) =>
            mergeRequestSiteVisitAssignment(request, supervisors),
          ),
      );
    } catch (error) {
      setProjectRequests([]);
      setRequestError(
        error.message ||
          "Could not load client requests from database. Please check backend API.",
      );
    } finally {
      setIsLoadingRequests(false);
    }
  };

  const loadDashboardData = async () => {
    try {
      setIsLoadingDashboard(true);
      setDashboardError("");

      const [
        projectsResponse,
        updatesResponse,
        notificationsResponse,
        materialResponse,
        suppliersResponse,
        reportsResponse,
        documentsResponse,
        safetyResponse,
        laborResponse,
        laborSummaryResponse,
      ] = await Promise.all([
        callProjectAPI("getCompanyProjects"),
        callProjectAPI("getRecentUpdates"),
        supplierAPI.getUserNotifications().catch(() => ({ data: [] })),
        typeof supplierAPI.getCompanyMaterialShortages === "function"
          ? supplierAPI
              .getCompanyMaterialShortages()
              .catch(() => callProjectAPI("getMaterialRequests"))
          : callProjectAPI("getMaterialRequests"),
        supplierAPI.getAvailableSuppliers(),
        callProjectAPI("getReports"),
        callProjectAPI("getDocuments"),
        callProjectAPI("getSafetyReports"),
        callProjectAPI("getLaborRecords"),
        callProjectAPI("getLaborSummary"),
      ]);

      setActiveProjects(
        getArrayData(projectsResponse.data)
          .map(normalizeProject)
          .map((project) =>
            mergeProjectSupervisorAssignment(project, supervisors),
          ),
      );
      setRecentUpdates(getArrayData(updatesResponse.data).map(normalizeUpdate));
      setNotifications(
        getArrayData(notificationsResponse.data).map(normalizeNotification),
      );
      setMaterialRequests(
        getArrayData(materialResponse.data).map(normalizeMaterialRequestRecord),
      );
      setSuppliers(
        getArrayData(suppliersResponse)
          .map(normalizeAvailableSupplier)
          .filter(
            (supplier, index, array) =>
              array.findIndex(
                (item) =>
                  String(item.id) === String(supplier.id) ||
                  String(item.supplierEmail || "").toLowerCase() ===
                    String(supplier.supplierEmail || "").toLowerCase(),
              ) === index,
          ),
      );
      setReports(
        getArrayData(reportsResponse.data).map(normalizeGenericRecord),
      );
      setDocuments(
        getArrayData(documentsResponse.data).map(normalizeGenericRecord),
      );
      setSafetyReports(
        getArrayData(safetyResponse.data).map(normalizeSafetyRecord),
      );
      setLaborRecords(
        getArrayData(laborResponse.data).map(normalizeLaborRecord),
      );
      const errors = [
        projectsResponse,
        updatesResponse,
        notificationsResponse,
        materialResponse,
        suppliersResponse,
        reportsResponse,
        documentsResponse,
        safetyResponse,
        laborResponse,
        laborSummaryResponse,
      ]
        .filter((item) => item.message && !item.missing)
        .map((item) => item.message);

      if (errors.length > 0) {
        setDashboardError(
          "Some database records could not be loaded. Please check backend API routes.",
        );
      }
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  const loadCompanyPayments = async () => {
    try {
      const [projectPaymentResponse, materialPaymentResponse] =
        await Promise.all([
          typeof paymentAPI?.getCompanyPayments === "function"
            ? paymentAPI.getCompanyPayments()
            : Promise.resolve({ data: {} }),
          typeof paymentAPI?.getCompanyMaterialReportPayments === "function"
            ? paymentAPI.getCompanyMaterialReportPayments()
            : Promise.resolve({ data: [] }),
        ]);

      const projectData = projectPaymentResponse?.data || {};

      setPaymentHistory(projectData.payments || []);
      setPaymentProjectSummaries(projectData.projects || []);
      setMaterialReportPayments(
        getArrayData(materialPaymentResponse).map(
          normalizeMaterialReportPaymentPlan,
        ),
      );
    } catch (error) {
      console.error("Load company payments error:", error);
      setPaymentHistory([]);
      setPaymentProjectSummaries([]);
      setMaterialReportPayments([]);
    }
  };
  const loadSupplierQuotationData = async () => {
    try {
      const [quotesResponse, reportsResponse] = await Promise.all([
        supplierAPI.getCompanySupplierQuotes(),
        supplierAPI.getCompanyClientMaterialReports(),
      ]);

      setSupplierQuotes(
        getArrayData(quotesResponse).map(normalizeSupplierQuote),
      );

      setClientMaterialReports(
        getArrayData(reportsResponse).map(normalizeClientMaterialReport),
      );
    } catch (error) {
      setSupplierQuoteStatus({
        type: "error",
        text:
          error.message ||
          "Failed to load supplier quotations and client material reports.",
      });
    }
  };
  const loadCompanySupplierDeliveries = async (showLoading = false) => {
    try {
      if (showLoading) setIsLoadingSupplierDeliveries(true);

      if (typeof supplierAPI.getCompanyFinalOrders !== "function") {
        setSupplierDeliveries([]);
        setSupplierDeliveryError(
          "supplierAPI.getCompanyFinalOrders is not connected.",
        );
        return;
      }

      const response = await supplierAPI.getCompanyFinalOrders();
      setSupplierDeliveries(getArrayData(response));
      setSupplierDeliveryError("");
    } catch (error) {
      setSupplierDeliveryError(
        error.message || "Failed to load supplier delivery tracking.",
      );
    } finally {
      if (showLoading) setIsLoadingSupplierDeliveries(false);
    }
  };

  const loadCompanyActivityFeed = async () => {
    const [updatesResponse, notificationsResponse] = await Promise.all([
      callProjectAPI("getRecentUpdates"),
      supplierAPI.getUserNotifications().catch(() => ({ data: [] })),
    ]);

    setRecentUpdates(getArrayData(updatesResponse.data).map(normalizeUpdate));
    setNotifications(
      getArrayData(notificationsResponse.data).map(normalizeNotification),
    );
  };

  const loadOperationalRecords = async () => {
    try {
      const [updatesResponse, materialResponse, safetyResponse, laborResponse] =
        await Promise.all([
          callProjectAPI("getRecentUpdates"),
          typeof supplierAPI.getCompanyMaterialShortages === "function"
            ? supplierAPI
                .getCompanyMaterialShortages()
                .catch(() => callProjectAPI("getMaterialRequests"))
            : callProjectAPI("getMaterialRequests"),
          callProjectAPI("getSafetyReports"),
          callProjectAPI("getLaborRecords"),
        ]);

      setRecentUpdates(getArrayData(updatesResponse.data).map(normalizeUpdate));
      setMaterialRequests(
        getArrayData(materialResponse.data).map(normalizeMaterialRequestRecord),
      );
      setSafetyReports(
        getArrayData(safetyResponse.data).map(normalizeSafetyRecord),
      );
      setLaborRecords(
        getArrayData(laborResponse.data).map(normalizeLaborRecord),
      );
    } catch {
      // Keep the latest successful operational records during temporary failures.
    }
  };
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    loadProjectRequests();
    loadDashboardData();
    loadCompanyPayments();
    loadSupervisors();
    loadSupplierQuotationData();
    loadCompanySupplierDeliveries(true);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadCompanySupplierDeliveries(false);
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadCompanyActivityFeed();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadOperationalRecords();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (supervisors.length === 0) return;

    setActiveProjects((prevProjects) =>
      prevProjects.map((project) =>
        mergeProjectSupervisorAssignment(project, supervisors),
      ),
    );
    setProjectRequests((prevRequests) =>
      prevRequests.map((request) =>
        mergeRequestSiteVisitAssignment(request, supervisors),
      ),
    );
  }, [supervisors]);

  const pendingRequests = useMemo(
    () => projectRequests.filter((request) => request.status === "pending"),
    [projectRequests],
  );

  const siteVisitRequests = useMemo(() => {
    return projectRequests
      .filter((request) => {
        const status = normalizeStatus(request.status);
        const visitStatus = normalizeStatus(request.visitStatus);
        const hasSiteVisitHistory = Boolean(
          request.siteVisitAssignmentId ||
            request.assignedSiteVisitSupervisorId ||
            request.assignedSiteVisitSupervisorName ||
            request.siteVisitSupervisorId ||
            request.siteVisitNote,
        );

        if (["rejected", "declined", "cancelled", "canceled"].includes(status)) {
          return false;
        }

        return (
          hasSiteVisitHistory ||
          ["confirmed", "quotation_preparing", "quotation_sent", "project_accepted"].includes(
            status,
          ) ||
          [
            "assigned",
            "visited",
            "quotation_preparing",
            "quotation_sent",
            "quotation_accepted",
          ].includes(visitStatus)
        );
      })
      .map((request) => mergeRequestSiteVisitAssignment(request, supervisors));
  }, [projectRequests, supervisors]);

  const activeProjectRecords = useMemo(
    () => activeProjects.filter((project) => !isCompletedProject(project)),
    [activeProjects],
  );

  const completedProjects = useMemo(
    () => activeProjects.filter((project) => isCompletedProject(project)),
    [activeProjects],
  );

  const companyPaymentHistory = useMemo(() => paymentHistory, [paymentHistory]);

  const companyMaterialReportPayments = useMemo(
    () => materialReportPayments,
    [materialReportPayments],
  );

  const activityFeed = useMemo(() => {
    const systemNotifications = notifications.map((item) => ({
      key: `notification:${item.id}`,
      source: "notification",
      title: item.title || "Notification",
      message: item.message || "No notification message.",
      project: item.projectTitle || item.project_title || "",
      status: item.status || "",
      progress: null,
      createdAt: item.createdAt || "",
    }));

    const projectUpdates = recentUpdates.map((update) => ({
      key: `project-update:${update.id}`,
      source: "project_update",
      title: update.title || "Project update",
      message: update.description || "Project activity updated.",
      project: update.project || "Project",
      status: update.status || "Updated",
      progress:
        update.progress === null || update.progress === undefined
          ? null
          : Number(update.progress || 0),
      createdAt: update.time || "",
    }));

    return [...systemNotifications, ...projectUpdates].sort((a, b) => {
      const aTime = Date.parse(a.createdAt || "") || 0;
      const bTime = Date.parse(b.createdAt || "") || 0;
      return bTime - aTime;
    });
  }, [notifications, recentUpdates]);

  useEffect(() => {
    if (isLoadingDashboard) return;

    const currentKeys = activityFeed.map((item) => item.key);

    if (!activityBaselineReadyRef.current) {
      currentKeys.forEach((key) => activityKnownKeysRef.current.add(key));
      activityBaselineReadyRef.current = true;
      return;
    }

    const newKeys = currentKeys.filter(
      (key) => !activityKnownKeysRef.current.has(key),
    );

    currentKeys.forEach((key) => activityKnownKeysRef.current.add(key));

    if (newKeys.length > 0) {
      setUnreadActivityKeys((previous) => [
        ...new Set([...newKeys, ...previous]),
      ]);
    }
  }, [activityFeed, isLoadingDashboard]);

  const revenueProjects = useMemo(() => {
    if (paymentProjectSummaries.length > 0) {
      return paymentProjectSummaries.map((project) => ({
        key: String(project.projectId || project.projectKey),
        projectName: project.projectName || "Project",
        clientName: project.clientName || "Client",
        budget: Number(project.budget || 0),
        paidAmount: Number(project.paidAmount || 0),
        pendingAmount: Number(project.pendingAmount || 0),
        paymentCount: companyPaymentHistory.filter(
          (payment) =>
            String(payment.projectId || payment.projectKey) ===
            String(project.projectId || project.projectKey),
        ).length,
        lastPaymentAt:
          companyPaymentHistory.find(
            (payment) =>
              String(payment.projectId || payment.projectKey) ===
              String(project.projectId || project.projectKey),
          )?.paidAt || "",
      }));
    }

    return activeProjects.map((project) => {
      const budget = getCurrencyNumber(project.budget);

      return {
        key: getProjectPaymentKey(project),
        projectName: project.name,
        clientName: project.client,
        budget,
        paidAmount: Number(project.paidAmount || 0),
        pendingAmount:
          project.pendingAmount !== undefined && project.pendingAmount !== null
            ? getCurrencyNumber(project.pendingAmount)
            : Math.max(0, budget - Number(project.paidAmount || 0)),
        paymentCount: 0,
        lastPaymentAt: "",
      };
    });
  }, [activeProjects, paymentProjectSummaries, companyPaymentHistory]);

  const projectPaymentRevenue = useMemo(
    () =>
      companyPaymentHistory.reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0,
      ),
    [companyPaymentHistory],
  );

  const materialReportRevenue = useMemo(
    () =>
      companyMaterialReportPayments.reduce(
        (total, plan) => total + Number(plan.paidAmount || 0),
        0,
      ),
    [companyMaterialReportPayments],
  );

  const totalRevenue = projectPaymentRevenue + materialReportRevenue;

  const totalRevenuePending = useMemo(() => {
    const projectPending = revenueProjects.reduce(
      (total, project) => total + Number(project.pendingAmount || 0),
      0,
    );

    const materialPending = companyMaterialReportPayments.reduce(
      (total, plan) => total + Number(plan.remainingAmount || 0),
      0,
    );

    return projectPending + materialPending;
  }, [revenueProjects, companyMaterialReportPayments]);

  const filteredRequests = useMemo(() => {
    const keyword = searchTerm.toLowerCase();

    return projectRequests.filter((request) =>
      [request.title, request.clientName, request.location, request.status]
        .join(" ")
        .toLowerCase()
        .includes(keyword),
    );
  }, [projectRequests, searchTerm]);

  const sidebarItems = [
    ["dashboard", "Project Dashboard", LayoutDashboard],
    ["projects", "Projects", Hammer],
    ["revenue", "Revenue", CreditCard],
    ["supervisors", "Supervisors", UserCheck],
    ["requests", "Client Requests", ClipboardList],
    ["suppliers", "Suppliers", Truck],
    ["supplierQuotes", "Supplier Quotations", FileText],
    ["deliveries", "Supplier Deliveries", PackageCheck],
    ["reports", "Reports & Analytics", BarChart3],
   
    ["safety", "Safety & Quality", ShieldCheck],
    ["issues", "Support & Issues", AlertCircle],  
  ];

  const stats = [
    [
      "Active Projects",
      activeProjectRecords.length,
      "Currently running projects",
      Hammer,
      "DB",
      () => setActiveModule("projects"),
    ],
    [
      "Supervisors",
      supervisors.length,
      "Company site supervisors",
      UserCheck,
      "DB",
      () => setActiveModule("supervisors"),
    ],
    [
      "Client Requests",
      pendingRequests.length,
      "Pending client requests",
      ClipboardList,
      "DB",
      () => setActiveModule("requests"),
    ],
    [
      "Completed Projects",
      completedProjects.length,
      "Completed project records",
      CheckCircle2,
      "DB",
      () => setActiveModule("reports"),
    ],
    [
      "Revenue",
      formatCompactCurrency(totalRevenue),
      "Total received payments",
      CreditCard,
      "Live",
      () => setActiveModule("revenue"),
    ],
  ];

  const refreshAllData = async () => {
    await Promise.all([
      loadProjectRequests(),
      loadDashboardData(),
      loadCompanyPayments(),
      loadSupervisors(),
      loadSupplierQuotationData(),
      loadCompanySupplierDeliveries(false),
    ]);
  };

  const closeModal = () => {
    setActiveModal(null);
    setSelectedProject(null);
    setSelectedRequest(null);
    setProcurementReport(null);
    setActiveMessageRequest(null);
    setRequestMessages([]);
    setReplyMessage("");
    setMessageFiles([]);
    setMessageError("");
    setFormError("");
    setFormSuccess("");
    setSupervisorStatus({ type: "", message: "" });
  };

  const openActivityNotifications = () => {
    setActiveModal("notifications");
  };

  const closeActivityNotifications = () => {
    setUnreadActivityKeys([]);
    closeModal();
  };

  const openProjectDetails = (project) => {
    setSelectedProject(project);
    setActiveModal("projectDetails");
  };

  const handleUpdateStatus = async (requestId, status) => {
    try {
      if (status === "rejected") {
        await projectRequestAPI.rejectRequest(requestId);
      } else {
        await projectRequestAPI.confirmRequest(requestId);
      }

      await Promise.all([loadProjectRequests(), loadDashboardData()]);
      setActiveModule(status === "rejected" ? "requests" : "supervisors");
    } catch (error) {
      alert(error.message || "Failed to update request");
    }
  };

  const openMessageModal = async (request) => {
    try {
      setActiveMessageRequest(request);
      setSelectedRequest(request);
      setReplyMessage("");
      setMessageFiles([]);
      setMessageError("");
      setActiveModal("message");

      const requestId = request.requestId || request.id;
      const response = await messageAPI.getRequestMessages(requestId);
      setRequestMessages(getArrayData(response));
    } catch (error) {
      setRequestMessages([]);
      setMessageError(error.message || "Failed to load messages");
    }
  };

  const handleSendReply = async (event) => {
    event.preventDefault();

    if (!activeMessageRequest) {
      setMessageError("No request selected for chat.");
      return;
    }

    if (!replyMessage.trim() && messageFiles.length === 0) {
      setMessageError("Please type a message or select at least one photo.");
      return;
    }

    try {
      setMessageError("");

      const attachments = await Promise.all(
        messageFiles.map((file) => fileToDataUrl(file)),
      );

      const requestId =
        activeMessageRequest.requestId || activeMessageRequest.id;

      const response = await messageAPI.sendRequestMessage(
        requestId,
        replyMessage,
        attachments,
      );

      const newMessage = response?.data || response;

      if (newMessage?.id) {
        setRequestMessages((prev) => [...prev, newMessage]);
      } else {
        const reloadResponse = await messageAPI.getRequestMessages(requestId);
        setRequestMessages(getArrayData(reloadResponse));
      }

      setReplyMessage("");
      setMessageFiles([]);
    } catch (error) {
      setMessageError(error.message || "Failed to send reply");
    }
  };

  const handleMessageFileUpload = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length === 0) return;

    const allowedFiles = selectedFiles.filter((file) =>
      file.type.startsWith("image/"),
    );

    if (allowedFiles.length !== selectedFiles.length) {
      setMessageError("Only image files are allowed.");
    } else {
      setMessageError("");
    }

    setMessageFiles((prev) => [...prev, ...allowedFiles]);

    event.target.value = "";
  };

  const removeMessageFile = (indexToRemove) => {
    setMessageFiles((prev) =>
      prev.filter((_, index) => index !== indexToRemove),
    );
  };

  const handleApproveAcceptedProject = async (request) => {
    const requestId = Number(request?.id || 0);
    const paidAmount = Number(request?.paidAmount || 0);

    if (!requestId) {
      alert("Project request ID is missing.");
      return;
    }

    if (paidAmount <= 0) {
      alert(
        "This project can be approved only after the client completes at least one payment.",
      );
      return;
    }

    try {
      setApprovingRequestId(requestId);
      await projectRequestAPI.acceptApprovalProject(requestId);

      await Promise.all([
        loadProjectRequests(),
        loadDashboardData(),
        loadCompanyPayments(),
        loadSupervisors(),
      ]);

      setActiveModule("projects");
    } catch (error) {
      alert(error.message || "Failed to approve project");
    } finally {
      setApprovingRequestId(null);
    }
  };

  const handleCreateSupervisor = async (event) => {
    event.preventDefault();

    try {
      setSupervisorStatus({ type: "", message: "" });

      await supervisorAPI.createSupervisor(supervisorForm);

      setSupervisorForm({ name: "", email: "", password: "" });
      setSupervisorStatus({
        type: "success",
        message: "Supervisor login created and saved to database.",
      });

      await loadSupervisors();
    } catch (error) {
      setSupervisorStatus({
        type: "error",
        message: error.message || "Failed to create supervisor.",
      });
    }
  };

  const openAssignSupervisor = (project) => {
    const projectWithSupervisor = mergeProjectSupervisorAssignment(
      project,
      supervisors,
    );

    setSelectedProject(projectWithSupervisor);
    setAssignSupervisorForm({
      projectId: projectWithSupervisor?.id
        ? String(projectWithSupervisor.id)
        : "",
      supervisorId: projectWithSupervisor?.assignedSupervisorId
        ? String(projectWithSupervisor.assignedSupervisorId)
        : "",
    });
    setSupervisorStatus({ type: "", message: "" });
    setActiveModal("assignSupervisor");
  };

  const handleAssignSupervisor = async (event) => {
    event.preventDefault();

    try {
      setSupervisorStatus({ type: "", message: "" });

      await supervisorAPI.assignSupervisorToProject({
        projectId: assignSupervisorForm.projectId,
        supervisorId: assignSupervisorForm.supervisorId,
      });

      const assignedSupervisor = supervisors.find(
        (supervisor) =>
          String(supervisor.id) === String(assignSupervisorForm.supervisorId),
      );

      if (assignedSupervisor) {
        const projectId = String(assignSupervisorForm.projectId);

        setActiveProjects((prevProjects) =>
          prevProjects.map((project) =>
            String(project.id) === projectId
              ? mergeProjectSupervisorAssignment(
                  {
                    ...project,
                    assignedSupervisorId: assignedSupervisor.id,
                    assignedSupervisorName: assignedSupervisor.name,
                    assignedSupervisorEmail: assignedSupervisor.email,
                  },
                  supervisors,
                )
              : project,
          ),
        );

        setSelectedProject((prevProject) =>
          prevProject && String(prevProject.id) === projectId
            ? mergeProjectSupervisorAssignment(
                {
                  ...prevProject,
                  assignedSupervisorId: assignedSupervisor.id,
                  assignedSupervisorName: assignedSupervisor.name,
                  assignedSupervisorEmail: assignedSupervisor.email,
                },
                supervisors,
              )
            : prevProject,
        );
      }

      setSupervisorStatus({
        type: "success",
        message: "Supervisor assigned to project successfully.",
      });

      await Promise.all([loadDashboardData(), loadSupervisors()]);
    } catch (error) {
      setSupervisorStatus({
        type: "error",
        message: error.message || "Failed to assign supervisor.",
      });
    }
  };

  const handleAssignSupervisorToSiteVisit = async (
    requestId,
    supervisorIdOverride = null,
  ) => {
    const supervisorId =
      supervisorIdOverride || siteVisitSupervisorSelections[requestId];

    if (!supervisorId) {
      setSupervisorStatus({
        type: "error",
        message: "Please select a supervisor for the site visit.",
      });
      return;
    }

    const requestBeforeChange = projectRequests.find(
      (request) => String(request.id) === String(requestId),
    );
    const hadSupervisorBefore = Boolean(
      requestBeforeChange?.assignedSiteVisitSupervisorId ||
      requestBeforeChange?.assignedSiteVisitSupervisorName,
    );

    try {
      setSupervisorStatus({ type: "", message: "" });

      if (typeof supervisorAPI?.assignSupervisorToRequest !== "function") {
        setSupervisorStatus({
          type: "error",
          message:
            "supervisorAPI.assignSupervisorToRequest is not connected in api.js.",
        });
        return;
      }

      await supervisorAPI.assignSupervisorToRequest({
        requestId,
        supervisorId,
      });

      const assignedSupervisor = supervisors.find(
        (supervisor) => String(supervisor.id) === String(supervisorId),
      );

      if (assignedSupervisor) {
        setProjectRequests((prevRequests) =>
          prevRequests.map((request) =>
            String(request.id) === String(requestId)
              ? mergeRequestSiteVisitAssignment(
                  {
                    ...request,
                    visitStatus:
                      normalizeStatus(request.visitStatus) === "visited"
                        ? "visited"
                        : "assigned",
                    assignedSiteVisitSupervisorId: assignedSupervisor.id,
                    assignedSiteVisitSupervisorName: assignedSupervisor.name,
                    assignedSiteVisitSupervisorEmail: assignedSupervisor.email,
                    siteVisitSupervisorId: assignedSupervisor.id,
                    siteVisitSupervisorName: assignedSupervisor.name,
                    siteVisitSupervisorEmail: assignedSupervisor.email,
                  },
                  supervisors,
                )
              : request,
          ),
        );
      }

      setSiteVisitSupervisorSelections((previous) => ({
        ...previous,
        [requestId]: "",
      }));

      setSupervisorStatus({
        type: "success",
        message: hadSupervisorBefore
          ? "Site visit supervisor changed successfully."
          : "Supervisor assigned for site visit successfully.",
      });

      // Keep the optimistic request assignment visible immediately. The backend
      // assignment is already saved above; only refresh the supervisor roster.
      await loadSupervisors();
    } catch (error) {
      setSupervisorStatus({
        type: "error",
        message:
          error.message ||
          (hadSupervisorBefore
            ? "Failed to change the site visit supervisor."
            : "Failed to assign supervisor for site visit."),
      });
    }
  };

  const handleMaterialSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setFormSuccess("");

    const method = projectRequestAPI?.createMaterialRequest;

    if (typeof method !== "function") {
      setFormError(
        "Material request backend API is not connected yet. Add projectRequestAPI.createMaterialRequest().",
      );
      return;
    }

    try {
      await method({
        projectId: materialForm.projectId,
        material: materialForm.material,
        quantity: materialForm.quantity,
        note: materialForm.note,
      });

      setMaterialForm({ projectId: "", material: "", quantity: "", note: "" });
      setFormSuccess("Material request saved to database.");
      await loadDashboardData();
    } catch (error) {
      setFormError(error.message || "Failed to save material request");
    }
  };

  const handleProgressSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setFormSuccess("");

    const method =
      projectRequestAPI?.updateProjectProgress ||
      projectRequestAPI?.createProgressUpdate;

    if (typeof method !== "function") {
      setFormError(
        "Progress update backend API is not connected yet. Add projectRequestAPI.updateProjectProgress().",
      );
      return;
    }

    try {
      await method({
        projectId: progressForm.projectId,
        supervisorId: progressForm.supervisorId || null,
        progress: progressForm.progress,
        stage: progressForm.stage,
        note: progressForm.note,
      });

      setProgressForm({
        projectId: "",
        supervisorId: "",
        progress: "",
        stage: "",
        note: "",
      });
      setFormSuccess("Project progress saved to database.");
      await loadDashboardData();
    } catch (error) {
      setFormError(error.message || "Failed to save progress update");
    }
  };

  const openSupplierSendPanel = (request) => {
    setSelectedSupplierReport(request);
    setSelectedSupplierIds([]);
    setSupplierSendMessage(
      `Please provide item-wise material quotation for "${request.title}".`,
    );
    setSupplierSendStatus({ type: "", text: "" });
    setActiveModule("suppliers");

    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 100);
  };

  const toggleSupplierSelection = (supplierId) => {
    setSelectedSupplierIds((prev) => {
      const cleanId = Number(supplierId);

      if (prev.includes(cleanId)) {
        return prev.filter((id) => id !== cleanId);
      }

      return [...prev, cleanId];
    });
  };

  const sendReportToSelectedSuppliers = async () => {
    try {
      if (!selectedSupplierReport?.id) {
        setSupplierSendStatus({
          type: "error",
          text: "Please select a supervisor report first.",
        });
        return;
      }

      if (selectedSupplierIds.length === 0) {
        setSupplierSendStatus({
          type: "error",
          text: "Please select at least one supplier.",
        });
        return;
      }

      await supplierAPI.sendSiteReportToSupplier({
        requestId: selectedSupplierReport.id,
        supplierIds: selectedSupplierIds,
        message: supplierSendMessage,
      });

      setSupplierSendStatus({
        type: "success",
        text: "Supervisor report sent to selected supplier(s).",
      });

      setSelectedSupplierIds([]);
    } catch (error) {
      setSupplierSendStatus({
        type: "error",
        text: error.message || "Failed to send report to supplier(s).",
      });
    }
  };

  const decideSupplierQuoteItem = async (
    quoteItem,
    decision,
    allocation = {},
  ) => {
    try {
      setSupplierQuoteStatus({ type: "", text: "" });

      if (!quoteItem?.id) {
        setSupplierQuoteStatus({
          type: "error",
          text: "The selected quotation item is invalid.",
        });
        return false;
      }

      const selectedQuantity =
        decision === "accepted"
          ? Number(
              allocation.selectedQuantity ??
                allocation.selectedNowQuantity ??
                quoteItem.requestedQuantity ??
                0,
            )
          : 0;

      await supplierAPI.decideCompanyQuoteItem(quoteItem.id, {
        decision,
        selectedQuantity,
        companyNote:
          allocation.companyNote ||
          (decision === "accepted"
            ? "Selected by construction company."
            : "Rejected by construction company."),
      });

      setSupplierQuoteStatus({
        type: "success",
        text:
          decision === "accepted"
            ? `${quoteItem.itemName} selected from ${quoteItem.supplierName}.`
            : `${quoteItem.itemName} rejected from ${quoteItem.supplierName}.`,
      });

      await loadSupplierQuotationData();
      return true;
    } catch (error) {
      setSupplierQuoteStatus({
        type: "error",
        text: error.message || "Failed to save supplier selection.",
      });
      await loadSupplierQuotationData();
      return false;
    }
  };

  const acceptPrimarySupplierQuotation = async (quote) => {
    try {
      setSupplierQuoteStatus({ type: "", text: "" });

      if (!quote?.quoteId) {
        setSupplierQuoteStatus({
          type: "error",
          text: "The selected supplier quotation is invalid.",
        });
        return false;
      }

      if (typeof supplierAPI?.acceptPrimarySupplierQuote !== "function") {
        setSupplierQuoteStatus({
          type: "error",
          text: "supplierAPI.acceptPrimarySupplierQuote is not connected. Replace api.js and supplier backend files from the update package.",
        });
        return false;
      }

      await supplierAPI.acceptPrimarySupplierQuote(quote.quoteId);

      setSupplierQuoteStatus({
        type: "success",
        text: `${quote.supplierName} accepted as the primary supplier for ${quote.title}.`,
      });

      await loadSupplierQuotationData();
      return true;
    } catch (error) {
      setSupplierQuoteStatus({
        type: "error",
        text: error.message || "Failed to accept primary supplier quotation.",
      });
      await loadSupplierQuotationData();
      return false;
    }
  };

  const sendSelectedItemsReportToClient = async () => {
    try {
      setSupplierQuoteStatus({ type: "", text: "" });

      if (!clientReportForm.projectRequestId) {
        setSupplierQuoteStatus({
          type: "error",
          text: "Please select a project request before sending the final report.",
        });
        return false;
      }

      if (!clientReportForm.supervisorUserId) {
        setSupplierQuoteStatus({
          type: "error",
          text: "Please select the project supervisor who should receive this report.",
        });
        return false;
      }

const preparedCharges = (clientReportForm.charges || []).map((charge) => {
      const categoryName = charge.chargeName || charge.chargeType || "Other Charge";
      return {
        ...charge,
        chargeType: charge.chargeType || "other",
        chargeName: String(categoryName).trim(),
        quantity: Number(charge.quantity || 1),
        unitDays: Number(charge.unitDays || 1),
        unitPrice: Number(charge.unitPrice || 0),
        description: String(charge.description || "").trim(),
      };
    });

const invalidCharge = preparedCharges.find(
        (charge) =>
          !(charge.chargeName || charge.chargeType) ||
          !Number.isFinite(Number(charge.quantity)) ||
          Number(charge.quantity) <= 0 ||
          !Number.isInteger(Number(charge.quantity)) ||
          !Number.isFinite(Number(charge.unitDays)) ||
          Number(charge.unitDays) <= 0 ||
          !Number.isInteger(Number(charge.unitDays)) ||
          !Number.isFinite(Number(charge.unitPrice)) ||
          Number(charge.unitPrice) < 0,
      );

      if (invalidCharge) {
        setSupplierQuoteStatus({
          type: "error",
          text: "Each company charge must have a name, whole-number quantity, whole-number unit days, and a valid unit price.",
        });
        return false;
      }

      await supplierAPI.sendClientMaterialReport({
        projectRequestId: clientReportForm.projectRequestId,
        supervisorUserId: clientReportForm.supervisorUserId,
        title: clientReportForm.title || "Final Project Quotation Report",
        estimatedWorkingDays: clientReportForm.estimatedWorkingDays || null,
        companyNote: clientReportForm.companyNote || "",
        charges: preparedCharges,
      });

      setSupplierQuoteStatus({
        type: "success",
        text: "Final project report sent to the client and selected supplier(s).",
      });

      setClientReportForm({
        projectRequestId: "",
        supervisorUserId: "",
        title: "Material Quotation Report",
        estimatedWorkingDays: "",
        companyNote: "",
        charges: [createClientReportCharge()],
      });

      await loadSupplierQuotationData();
      return true;
    } catch (error) {
      setSupplierQuoteStatus({
        type: "error",
        text: error.message || "Failed to send the final project report.",
      });
      return false;
    }
  };

  const openProcurementApproval = (report) => {
    setSupplierQuoteStatus({ type: "", text: "" });
    setProcurementReport(report);
    setActiveModal("procurementApproval");
  };

  const sendAcceptedClientReportToSuppliers = async (payload) => {
    if (!procurementReport?.id) return;

    try {
      setIsSavingProcurement(true);
      setSupplierQuoteStatus({ type: "", text: "" });

      await supplierAPI.sendAcceptedReportToSuppliers(
        procurementReport.id,
        payload,
      );

      setSupplierQuoteStatus({
        type: "success",
        text: "Procurement approved and accepted materials sent to the relevant suppliers.",
      });

      closeModal();

      await Promise.all([
        loadSupplierQuotationData(),
        loadCompanyPayments(),
        loadCompanySupplierDeliveries(false),
      ]);
    } catch (error) {
      setSupplierQuoteStatus({
        type: "error",
        text:
          error.message ||
          "Failed to approve procurement and send supplier orders.",
      });
    } finally {
      setIsSavingProcurement(false);
    }
  };

  const renderMainContent = () => {
    if (activeModule === "dashboard") {
      return (
        <DashboardOverview
          stats={stats}
          isLoading={isLoadingDashboard}
          error={dashboardError}
        />
      );
    }
    if (activeModule === "projects") {
      return (
        <ProjectsPanel
          projects={activeProjectRecords}
          updates={recentUpdates}
          isLoading={isLoadingDashboard}
          openProject={openProjectDetails}
          refresh={loadDashboardData}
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
          refresh={loadProjectRequests}
          openRequest={(req) => {
            setSelectedRequest(req);
            setActiveModal("requestDetails");
          }}
          message={openMessageModal}
          accept={(id) => handleUpdateStatus(id, "accepted")}
          reject={(id) => handleUpdateStatus(id, "rejected")}
          approveProject={handleApproveAcceptedProject}
          approvingRequestId={approvingRequestId}
        />
      );
    }
    if (activeModule === "revenue") {
      return (
        <RevenuePanel
          revenueProjects={revenueProjects}
          paymentHistory={companyPaymentHistory}
          materialReportPayments={companyMaterialReportPayments}
          clientMaterialReports={clientMaterialReports}
          isLoading={isLoadingDashboard}
          refresh={loadCompanyPayments}
        />
      );
    }
    if (activeModule === "supervisors") {
      return (
        <div className="space-y-8">
          <SupervisorsPanel
            supervisors={supervisors}
            projects={activeProjects}
            siteVisitRequests={siteVisitRequests}
            siteVisitSupervisorSelections={siteVisitSupervisorSelections}
            setSiteVisitSupervisorSelections={setSiteVisitSupervisorSelections}
            assignSiteVisit={handleAssignSupervisorToSiteVisit}
            form={supervisorForm}
            setForm={setSupervisorForm}
            submit={handleCreateSupervisor}
            status={supervisorStatus}
            refresh={loadSupervisors}
            onSendToSuppliers={openSupplierSendPanel}
          />

          <MaterialShortageRequestsPanel
            records={materialRequests}
            suppliers={suppliers}
            isLoading={isLoadingDashboard}
            refresh={loadDashboardData}
          />
        </div>
      );
    }
    if (activeModule === "suppliers") {
      return (
        <SuppliersPanel
          suppliers={suppliers}
          selectedSupplierReport={selectedSupplierReport}
          selectedSupplierIds={selectedSupplierIds}
          toggleSupplierSelection={toggleSupplierSelection}
          supplierSendMessage={supplierSendMessage}
          setSupplierSendMessage={setSupplierSendMessage}
          supplierSendStatus={supplierSendStatus}
          sendReportToSelectedSuppliers={sendReportToSelectedSuppliers}
          setActiveModule={setActiveModule}
        />
      );
    }
    if (activeModule === "supplierQuotes") {
      return (
        <SupplierQuotationsPanel
          quotes={supplierQuotes}
          clientMaterialReports={clientMaterialReports}
          status={supplierQuoteStatus}
          refresh={loadSupplierQuotationData}
          acceptPrimaryQuote={acceptPrimarySupplierQuotation}
          decideItem={decideSupplierQuoteItem}
          projectRequests={projectRequests}
          clientReportForm={clientReportForm}
          setClientReportForm={setClientReportForm}
          sendReportToClient={sendSelectedItemsReportToClient}
          sendAcceptedReportToSuppliers={openProcurementApproval}
          supervisors={supervisors}
          activeProjects={activeProjects}
        />
      );
    }
    if (activeModule === "deliveries") {
      return (
        <CompanySupplierDeliveriesPanel
          orders={supplierDeliveries}
          isLoading={isLoadingSupplierDeliveries}
          error={supplierDeliveryError}
          refresh={() => loadCompanySupplierDeliveries(true)}
        />
      );
    }
    if (activeModule === "labor") {
      return (
        <ProjectDailyRecordsPanel
          records={laborRecords}
          type="labor"
          isLoading={isLoadingDashboard}
          refresh={loadDashboardData}
        />
      );
    }
    if (activeModule === "safety") {
      return (
        <ProjectDailyRecordsPanel
          records={safetyReports}
          type="safety"
          isLoading={isLoadingDashboard}
          refresh={loadDashboardData}
        />
      );
    }
    if (activeModule === "issues") {
      return <CompanyIssuesPanel />;
    }

    return (
      <GenericModule
        activeModule={activeModule}
        projects={activeProjects}
        materialRequests={materialRequests}
        suppliers={suppliers}
        reports={reports}
        documents={documents}
        safetyReports={safetyReports}
        laborRecords={laborRecords}
        isLoading={isLoadingDashboard}
        openMaterial={() => setActiveModal("material")}
        openProgress={() => setActiveModal("progress")}
        refresh={loadDashboardData}
      />
    );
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

  const [moduleTitle, moduleDescription] =
    moduleInfo[activeModule] || moduleInfo.dashboard;

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#070A0F] px-3 py-4 text-white sm:px-4 sm:py-5 lg:px-5 lg:py-6">
      <div className="mx-auto w-full max-w-[1600px]">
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
            className={`${isSidebarOpen ? "flex" : "hidden"} fixed bottom-3 left-3 top-3 z-[80] w-[min(86vw,290px)] flex-col overflow-y-auto rounded-[2rem] border border-slate-800 bg-slate-950 p-4 shadow-2xl shadow-black/40 xl:static xl:flex xl:min-h-[calc(100vh-48px)] xl:w-auto xl:overflow-visible xl:bg-slate-950/70 xl:shadow-xl xl:shadow-black/20`}
          >
            <div className="mb-6 rounded-3xl border border-amber-500/20 bg-amber-500/10 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500 text-black">
                  <Building2 size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-extrabold text-white">{companyName}</h2>
                  <p className="text-xs text-slate-400">Company Workspace</p>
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
                <p className="text-xs text-slate-500">Logged in company</p>
                <h3 className="mt-2 font-extrabold text-white">
                  {companyName}
                </h3>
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
                    placeholder="Search projects, clients, requests, revenue..."
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    className="w-full rounded-2xl border border-slate-800 bg-[#0B1120] py-3 pl-12 pr-4 text-sm text-white outline-none transition focus:border-amber-500"
                  />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveModal("quickCreate")}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400 sm:flex-none"
                  >
                    <Plus size={18} /> Quick Create
                  </button>
                  <button
                    type="button"
                    onClick={openActivityNotifications}
                    className={`relative rounded-2xl border p-3 transition ${
                      unreadActivityKeys.length > 0
                        ? "border-red-500/60 bg-red-500/10 text-red-300 shadow-lg shadow-red-500/10"
                        : "border-slate-800 text-slate-300 hover:border-amber-500 hover:text-amber-400"
                    }`}
                    aria-label="Open activity notifications"
                    title={
                      unreadActivityKeys.length > 0
                        ? `${unreadActivityKeys.length} new notification${
                            unreadActivityKeys.length === 1 ? "" : "s"
                          }`
                        : "Notifications"
                    }
                  >
                    <Bell
                      size={19}
                      className={
                        unreadActivityKeys.length > 0 ? "animate-pulse" : ""
                      }
                    />
                    {unreadActivityKeys.length > 0 && (
                      <span className="absolute -right-2 -top-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-extrabold text-white ring-2 ring-[#070A0F]">
                        {unreadActivityKeys.length > 99
                          ? "99+"
                          : unreadActivityKeys.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </section>

            <section className="relative overflow-hidden rounded-[1.5rem] border border-slate-800 p-5 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6 lg:p-7">
              <img
                src={dashImgOne}
                alt="Construction site dashboard background"
                className="absolute inset-0 h-full w-full scale-105 object-cover opacity-45 blur-[2px]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/55" />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/30" />
              <div className="absolute right-0 top-0 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
              <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
              <div className="relative z-10">
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-sm sm:tracking-[0.3em]">
                  {moduleTitle}
                </p>
                <h1 className="max-w-4xl text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl">
                  Good morning, Project Manager 👋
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

      {activeModal === "projectDetails" && selectedProject && (
        <Modal title="Project Details" close={closeModal}>
          <ProjectDetails project={selectedProject} />
        </Modal>
      )}

      {activeModal === "requestDetails" && selectedRequest && (
        <Modal title="Client Request Details" close={closeModal}>
          <RequestDetails
            request={selectedRequest}
            accept={() => {
              handleUpdateStatus(selectedRequest.id, "accepted");
              closeModal();
            }}
            reject={() => {
              handleUpdateStatus(selectedRequest.id, "rejected");
              closeModal();
            }}
            message={() => openMessageModal(selectedRequest)}
            onSendToSuppliers={(request) => {
              closeModal();
              openSupplierSendPanel(request);
            }}
          />
        </Modal>
      )}

      {activeModal === "message" && activeMessageRequest && (
        <Modal title="Client Messages" close={closeModal}>
          <MessageThread
            request={activeMessageRequest}
            messages={requestMessages}
            replyMessage={replyMessage}
            messageError={messageError}
            setReplyMessage={setReplyMessage}
            sendReply={handleSendReply}
            messageFiles={messageFiles}
            onFileUpload={handleMessageFileUpload}
            onRemoveFile={removeMessageFile}
          />
        </Modal>
      )}

      {activeModal === "quickCreate" && (
        <Modal title="Quick Create" close={closeModal}>
          <QuickCreate
            openMaterial={() => setActiveModal("material")}
            openProgress={() => setActiveModal("progress")}
          />
        </Modal>
      )}

      {activeModal === "material" && (
        <Modal title="Request Materials" close={closeModal}>
          <MaterialForm
            form={materialForm}
            setForm={setMaterialForm}
            submit={handleMaterialSubmit}
            projects={activeProjectRecords}
            error={formError}
            success={formSuccess}
          />
        </Modal>
      )}

      {activeModal === "progress" && (
        <Modal title="Update Project Progress" close={closeModal}>
          <ProgressForm
            form={progressForm}
            setForm={setProgressForm}
            submit={handleProgressSubmit}
            projects={activeProjectRecords}
            supervisors={supervisors}
            error={formError}
            success={formSuccess}
          />
        </Modal>
      )}

      {activeModal === "assignSupervisor" && selectedProject && (
        <Modal title="Assign Supervisor" close={closeModal}>
          <AssignSupervisorForm
            project={selectedProject}
            supervisors={supervisors}
            form={assignSupervisorForm}
            setForm={setAssignSupervisorForm}
            submit={handleAssignSupervisor}
            status={supervisorStatus}
          />
        </Modal>
      )}

      {activeModal === "procurementApproval" && procurementReport && (
        <Modal title="Approve Material Procurement" close={closeModal}>
          <ProcurementApprovalForm
            report={procurementReport}
            paymentPlan={companyMaterialReportPayments.find(
              (plan) => String(plan.reportId) === String(procurementReport.id),
            )}
            submit={sendAcceptedClientReportToSuppliers}
            isSaving={isSavingProcurement}
          />
        </Modal>
      )}

      {activeModal === "notifications" && (
        <Modal
          title="Activity Notifications"
          close={closeActivityNotifications}
        >
          <div className="space-y-4">
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#0B1120] p-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-extrabold text-white">
                  Company Activity Centre
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Recent project updates and system notifications appear here.
                </p>
              </div>
              <button
                type="button"
                onClick={loadCompanyActivityFeed}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-amber-400 transition hover:border-amber-500"
              >
                <RefreshCcw size={16} />
                Refresh
              </button>
            </div>

            {activityFeed.length === 0 ? (
              <EmptyState title="No project updates or notifications found from database." />
            ) : (
              activityFeed.map((item) => {
                const isUnread = unreadActivityKeys.includes(item.key);

                return (
                  <div
                    key={item.key}
                    className={`rounded-2xl border p-4 text-slate-300 transition ${
                      isUnread
                        ? "border-red-500/40 bg-red-500/5"
                        : "border-slate-800 bg-slate-950/70"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] ${
                              item.source === "project_update"
                                ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                                : "border-blue-500/30 bg-blue-500/10 text-blue-300"
                            }`}
                          >
                            {item.source === "project_update"
                              ? "Project Update"
                              : "System"}
                          </span>

                          {isUnread && (
                            <span className="rounded-full bg-red-500 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white">
                              New
                            </span>
                          )}
                        </div>

                        {item.project && (
                          <p className="mt-3 text-sm font-bold text-amber-400">
                            {item.project}
                          </p>
                        )}

                        <h3 className="mt-1 font-extrabold text-white">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                          {item.message}
                        </p>
                      </div>

                      {item.status && (
                        <span className="w-fit rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-bold capitalize text-slate-300">
                          {String(item.status).replaceAll("_", " ")}
                        </span>
                      )}
                    </div>

                    {item.source === "project_update" &&
                      item.progress !== null && (
                        <div className="mt-4">
                          <div className="mb-2 flex items-center justify-between text-xs">
                            <span className="text-slate-500">Progress</span>
                            <span className="font-extrabold text-amber-400">
                              {Math.min(100, Math.max(0, item.progress))}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-amber-500"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, item.progress),
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}

                    {item.createdAt && (
                      <p className="mt-3 text-xs text-slate-500">
                        {Number.isNaN(Date.parse(item.createdAt))
                          ? item.createdAt
                          : new Date(item.createdAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Modal>
      )}
    </main>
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

function DashboardOverview({ stats, isLoading, error }) {
  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm font-semibold text-amber-300">
          {error}
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {stats.map(([title, value, description, Icon, tag, action]) => (
          <button
            key={title}
            type="button"
            onClick={action}
            className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 text-left shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-amber-500/60"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
              <Icon size={23} />
            </div>
            <p className="text-sm font-semibold text-slate-400">{title}</p>
            <h2
              title={String(isLoading ? "..." : value)}
              className={`mt-2 whitespace-nowrap font-extrabold leading-none text-white ${
                String(isLoading ? "..." : value).length > 12
                  ? "text-[1.05rem] sm:text-[1.2rem] xl:text-[1.35rem]"
                  : String(isLoading ? "..." : value).length > 8
                    ? "text-2xl xl:text-[1.65rem]"
                    : "text-3xl"
              }`}
            >
              {isLoading ? "..." : value}
            </h2>
            <p className="mt-2 text-xs text-emerald-400">{tag}</p>
            <p className="mt-1 text-xs text-slate-500">{description}</p>
          </button>
        ))}
      </section>
    </div>
  );
}

function ProjectSmallCard({ project, openProject }) {
  const progressPercent = Number(project.progress || 0);
  const isCompleted = progressPercent >= 100 || String(project.status).toLowerCase().includes("complete");

  const supervisorDisplay =
    project.assignedSupervisorName ||
    project.supervisorName ||
    project.supervisor ||
    "Not assigned";

  return (
    <div
      className={`rounded-3xl border p-5 text-left transition-all duration-300 ${
        isCompleted
          ? "border-emerald-500/50 bg-emerald-950/20 shadow-xl shadow-emerald-500/10 hover:border-emerald-400"
          : "border-slate-800 bg-[#0B1120] hover:-translate-y-1 hover:border-amber-500/60 shadow-black/20"
      }`}
    >
      <button type="button" onClick={() => openProject(project)} className="w-full text-left">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-xl font-extrabold text-white">{project.name}</h3>
            <p className="mt-1 text-sm text-amber-400">{project.client}</p>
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

        <p className="text-sm text-slate-400">{project.location || "Location not specified"}</p>
        <p className="mt-1 text-sm text-slate-400">Stage: {project.stage}</p>
        <p className="mt-1 text-sm text-slate-400">
          Supervisor: <span className="font-bold text-emerald-400">{supervisorDisplay}</span>
        </p>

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
      </button>

      {/* Client Rating Display for Company */}
      {project.rating && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
          <p className="text-[10px] font-extrabold uppercase text-emerald-300">Client Rating & Review</p>
          <div className="mt-1 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                size={14}
                className={s <= Number(project.rating) ? "fill-amber-400 text-amber-400" : "text-slate-600"}
              />
            ))}
            <span className="ml-1 text-xs font-bold text-white">({project.rating}/5)</span>
          </div>
          {project.client_review && (
            <p className="mt-1 text-xs text-slate-300 italic">"{project.client_review}"</p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => openProject(project)}
        className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-extrabold transition ${
          isCompleted
            ? "bg-emerald-500 text-black hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
            : "border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500 hover:text-black"
        }`}
      >
        {isCompleted ? "Completed (View Breakdown)" : "View Stage Breakdown"}
      </button>
    </div>
  );
}

function ProjectsPanel({ projects, updates = [], isLoading, openProject, refresh }) {
  const [selectedUpdateProject, setSelectedUpdateProject] = useState(null);

  const projectUpdates = useMemo(() => {
    if (!selectedUpdateProject) return [];
    const projectId = String(selectedUpdateProject.id || "");
    const requestId = String(selectedUpdateProject.requestId || "");
    const projectName = String(selectedUpdateProject.name || "").toLowerCase();

    return updates
      .filter((update) => {
        const updateProjectId = String(update.projectId || update.project_id || "");
        const updateProjectName = String(update.project || update.projectName || "").toLowerCase();
        return (
          (projectId && updateProjectId === projectId) ||
          (requestId && updateProjectId === requestId) ||
          (projectName && updateProjectName === projectName)
        );
      })
      .sort((a, b) => (Date.parse(b.time || b.createdAt || "") || 0) - (Date.parse(a.time || a.createdAt || "") || 0));
  }, [selectedUpdateProject, updates]);

  return (
    <>
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Active Projects</h2>
            <p className="mt-1 text-sm text-slate-400">
              Current project progress and daily site labor updated by assigned site supervisors.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
          >
            <RefreshCcw size={17} /> Refresh
          </button>
        </div>

        {isLoading && <LoadingState title="Loading projects from database..." />}
        {!isLoading && projects.length === 0 && (
          <EmptyState title="No active projects found from database." />
        )}
        {!isLoading && projects.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectSmallCard
                key={project.id}
                project={project}
                openProject={openProject}
                viewUpdates={setSelectedUpdateProject}
              />
            ))}
          </div>
        )}
      </section>


    </>
  );
}

function SiteVisitReportCard({ request, onSendToSuppliers }) {
  const hasReport = Boolean(request.siteVisitNote);

  if (!hasReport) {
    return null;
  }

  const supervisorName =
    request.siteVisitSupervisorName ||
    request.assignedSiteVisitSupervisorName ||
    "Supervisor";

  const supervisorEmail =
    request.siteVisitSupervisorEmail ||
    request.assignedSiteVisitSupervisorEmail;

  return (
    <div className="mt-5 rounded-3xl border border-emerald-500/20 bg-emerald-500/10 p-5">
      <div className="mb-4 flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-400">
            Supervisor Site Visit Report
          </p>

          <h4 className="mt-2 text-xl font-extrabold text-white">
            Submitted by {supervisorName}
          </h4>

          {supervisorEmail && (
            <p className="mt-1 text-sm text-slate-400">{supervisorEmail}</p>
          )}
        </div>

        <span className="w-fit rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
          Site Visited
        </span>
      </div>

      <p className="text-sm text-slate-300">
        Visited At:{" "}
        <span className="font-bold text-white">
          {request.siteVisitedAt
            ? new Date(request.siteVisitedAt).toLocaleString()
            : "Not available"}
        </span>
      </p>

      <pre className="mt-4 whitespace-pre-wrap rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-sm leading-6 text-slate-300">
        {request.siteVisitNote}
      </pre>

      {request.suggestedProjectStages?.length > 0 && (
        <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
          <p className="text-sm font-bold text-amber-400">
            Suggested Construction Stages
          </p>

          <div className="mt-3 space-y-3">
            {request.suggestedProjectStages.map((stage, index) => {
              const materialsForStage = (request.stageMaterials || []).filter(
                (item) => {
                  const itemStageOrder = Number(item.stageOrder || 0);
                  const itemStageName = String(item.stageName || "")
                    .trim()
                    .toLowerCase();
                  const currentStageName = String(stage || "")
                    .trim()
                    .toLowerCase();

                  return (
                    itemStageOrder === index + 1 ||
                    itemStageName === currentStageName
                  );
                },
              );

              return (
                <div
                  key={`${request.id}-company-stage-${index}`}
                  className="rounded-xl border border-slate-800 bg-[#0B1120] p-4"
                >
                  <div className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-sm font-extrabold text-amber-400">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-slate-100">
                        {stage}
                      </p>

                      {materialsForStage.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">
                          No material details found for this stage.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-2">
                          {materialsForStage.map((material) => {
                            const itemName = material.itemName || "Material";
                            const isNone =
                              material.noMaterialRequired ||
                              String(itemName).toLowerCase() === "none";

                            return (
                              <div
                                key={`${request.id}-${stage}-${material.id}`}
                                className="rounded-xl border border-slate-700 bg-slate-950/80 p-3"
                              >
                                <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
                                  <p className="font-bold text-white">
                                    {isNone
                                      ? "None - No material required"
                                      : itemName}
                                  </p>

                                  {!isNone && (
                                    <span className="w-fit rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
                                      {material.quantity} {material.unit}
                                    </span>
                                  )}
                                </div>

                                {material.description && (
                                  <p className="mt-2 text-sm leading-6 text-slate-400">
                                    {isNone ? "Reason: " : "Description: "}
                                    {material.description}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm leading-6 text-blue-200">
        Supervisor report received. Send this report to one or many suppliers to
        request item-wise prices and availability.
      </div>

      <button
        type="button"
        onClick={() => onSendToSuppliers?.(request)}
        className="mt-5 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
      >
        Send Report to Supplier
      </button>
    </div>
  );
}

function RequestsPanel({
  requests,
  isLoading,
  error,
  searchTerm,
  setSearchTerm,
  refresh,
  openRequest,
  message,
  accept,
  reject,
  approveProject,
  approvingRequestId,
}) {
  const newClientRequests = useMemo(
    () =>
      requests.filter(
        (request) => normalizeStatus(request.status) === "pending",
      ),
    [requests],
  );

  const acceptedProjects = useMemo(
    () =>
      requests.filter((request) => {
        const requestStatus = normalizeStatus(request.status);

        return (
          ![
            "pending",
            "rejected",
            "declined",
            "cancelled",
            "canceled",
            "project_accepted",
          ].includes(requestStatus) &&
          normalizeStatus(request.approvalStatus) !== "closed" &&
          normalizeStatus(request.approvalStatus) !== "project_accepted"
        );
      }),
    [requests],
  );

  const RequestSummary = ({ request }) => (
    <button
      type="button"
      onClick={() => openRequest(request)}
      className="min-w-0 text-left"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xl font-extrabold text-white">{request.title}</h3>
        <span className="rounded-full border border-slate-700 bg-slate-950/80 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          Project #{request.id}
        </span>
      </div>

      <div className="mt-3 grid gap-2 text-sm text-slate-400 md:grid-cols-2">
        <p>Client: {request.clientName}</p>
        <p>Location: {request.location || "Not specified"}</p>
        <p>Project Type: {request.projectType || "Not specified"}</p>
        <p>Site Size: {request.siteSize || "Not specified"}</p>
        <p>Floors: {request.numberOfFloors || "Not specified"}</p>
        <p className="capitalize">
          Site Visit: {request.visitStatus || "not assigned"}
        </p>
      </div>

      {request.description && (
        <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-300">
          {request.description}
        </p>
      )}
    </button>
  );

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-extrabold text-white">
                Client Project Requests
              </h2>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-300">
                {newClientRequests.length} New
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Only new requests from clients are shown here. Confirm a request
              to move it into Accepted Projects.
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
              onClick={refresh}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
            >
              <RefreshCcw size={17} /> Refresh
            </button>
          </div>
        </div>

        {isLoading && <LoadingState title="Loading new client requests..." />}

        {error && (
          <div className="mb-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-amber-300">
            {error}
          </div>
        )}

        {!isLoading && newClientRequests.length === 0 ? (
          <EmptyState title="No new client project requests are waiting for review." />
        ) : null}

        {!isLoading && newClientRequests.length > 0 && (
          <div className="space-y-4">
            {newClientRequests.map((request) => (
              <div
                key={request.id}
                className="rounded-3xl border border-amber-500/20 bg-[#0B1120] p-5"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <RequestSummary request={request} />

                  <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                    <StatusBadge status={request.status} />

                    <button
                      type="button"
                      onClick={() => message(request)}
                      className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
                    >
                      <MessageSquareText size={16} /> Message Client
                    </button>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => accept(request.id)}
                        className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-emerald-400"
                      >
                        Accept Project
                      </button>
                      <button
                        type="button"
                        onClick={() => reject(request.id)}
                        className="rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-400"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[2rem] border border-emerald-500/20 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Accepted Projects
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Accepted client requests stay here during pre-construction. After
              the client makes at least one payment, approve the project to move
              it into the active Projects workspace.
            </p>
          </div>

          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
            {acceptedProjects.length} Accepted
          </span>
        </div>

        {isLoading && <LoadingState title="Loading accepted projects..." />}

        {!isLoading && acceptedProjects.length === 0 ? (
          <EmptyState title="No accepted client projects yet." />
        ) : null}

        {!isLoading && acceptedProjects.length > 0 && (
          <div className="space-y-4">
            {acceptedProjects.map((request) => (
              <div
                key={request.id}
                className="rounded-3xl border border-emerald-500/20 bg-[#0B1120] p-5"
              >
                <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                  <RequestSummary request={request} />

                  <div className="flex shrink-0 flex-col items-start gap-3 lg:items-end">
                    <StatusBadge status={request.status} />

                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-xs leading-5 text-slate-400">
                      <p>
                        Supervisor:{" "}
                        <span className="font-bold text-white">
                          {request.assignedSiteVisitSupervisorName ||
                            "Not assigned yet"}
                        </span>
                      </p>
                      <p className="mt-1 capitalize">
                        Visit Status:{" "}
                        <span className="font-bold text-white">
                          {request.visitStatus || "not assigned"}
                        </span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => message(request)}
                      className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
                    >
                      <MessageSquareText size={16} /> Message Client
                    </button>

                    <div className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-xs leading-5 text-slate-400 lg:min-w-[230px]">
                      <div className="flex items-center justify-between gap-3">
                        <span>Client Paid</span>
                        <span
                          className={`font-extrabold ${
                            Number(request.paidAmount || 0) > 0
                              ? "text-emerald-400"
                              : "text-amber-300"
                          }`}
                        >
                          {formatFullCurrency(request.paidAmount || 0)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-3">
                        <span>Payment Plan</span>
                        <span className="font-bold capitalize text-white">
                          {request.paymentPlan
                            ? String(request.paymentPlan).replace(/_/g, " ")
                            : "Not selected"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        Number(request.paidAmount || 0) <= 0 ||
                        String(approvingRequestId) === String(request.id)
                      }
                      onClick={() => approveProject(request)}
                      className={`w-full rounded-xl px-4 py-2.5 text-sm font-extrabold transition lg:min-w-[230px] ${
                        Number(request.paidAmount || 0) > 0
                          ? "bg-emerald-500 text-black hover:bg-emerald-400"
                          : "cursor-not-allowed border border-slate-700 bg-slate-900 text-slate-500"
                      }`}
                    >
                      {String(approvingRequestId) === String(request.id)
                        ? "Approving Project..."
                        : "Approve Project"}
                    </button>

                    {Number(request.paidAmount || 0) <= 0 && (
                      <p className="max-w-[230px] text-right text-[11px] leading-4 text-amber-300/80">
                        Waiting for the client to complete at least one payment.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function revenuePdfEscape(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapRevenuePdfText(value, maxLength = 88) {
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

function buildRevenuePdfBlob(lines = []) {
  const safeLines = lines.flatMap((line) => wrapRevenuePdfText(line));
  const linesPerPage = 48;
  const pages = [];

  for (let index = 0; index < safeLines.length; index += linesPerPage) {
    pages.push(safeLines.slice(index, index + linesPerPage));
  }

  if (pages.length === 0) pages.push(["SiteVision Revenue Report"]);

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
      ...pageLines.map((line) => `(${revenuePdfEscape(line)}) Tj T*`),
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

function triggerRevenuePdfDownload(lines, fileName) {
  const blob = buildRevenuePdfBlob(lines);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeRevenueFileName(value) {
  return (
    String(value || "Project")
      .replace(/[^a-z0-9]+/gi, "_")
      .replace(/^_+|_+$/g, "") || "Project"
  );
}

function getRevenuePlanLabel(project) {
  if (project.paymentPlan === "not_selected")
    return "Payment Plan Not Selected";
  if (project.paymentPlan === "half") return "Half Payment";
  if (project.paymentPlan === "monthly") {
    return `Monthly Payment (${project.installmentCount || 0} installments)`;
  }
  return "Full Payment";
}

function normalizeRevenuePayment(payment = {}) {
  return {
    id: payment.id || payment.paymentId || payment.payment_id || "",
    installmentNumber:
      payment.installmentNumber || payment.installment_number || 1,
    amount: Number(payment.amount || 0),
    percentage: Number(payment.percentage || 0),
    pendingBefore: Number(payment.pendingBefore || payment.pending_before || 0),
    pendingAfter: Number(payment.pendingAfter || payment.pending_after || 0),
    cardHolder: payment.cardHolder || payment.card_holder || "Client",
    cardLast4: payment.cardLast4 || payment.card_last4 || "",
    transactionRef:
      payment.transactionRef ||
      payment.transaction_ref ||
      payment.transactionReference ||
      "",
    status: payment.status || "completed",
    paidAt:
      payment.paidAt ||
      payment.paid_at ||
      payment.createdAt ||
      payment.created_at ||
      "",
  };
}

function downloadProjectRevenuePdf(project) {
  const planLabel = getRevenuePlanLabel(project);
  const paidPercent =
    project.totalAmount > 0
      ? Math.min(
          100,
          Math.round((project.paidAmount / project.totalAmount) * 100),
        )
      : 0;

  const lines = [
    "SITEVISION - PROJECT REVENUE STATEMENT",
    "",
    `Project: ${project.projectName}`,
    `Project ID: ${project.projectId || "Not available"}`,
    `Client: ${project.clientName || "Client"}`,
    `Supervisor: ${project.supervisorName || "Not assigned"}`,
    `Payment Plan: ${planLabel}`,
    `Payment Status: ${String(project.paymentStatus || "not_started").replaceAll("_", " ")}`,
    "",
    "FINANCIAL SUMMARY",
    `Total Project Price: ${formatFullCurrency(project.totalAmount)}`,
    `Client Paid: ${formatFullCurrency(project.paidAmount)}`,
    `Client Outstanding: ${formatFullCurrency(project.remainingAmount)}`,
    `Payment Progress: ${paidPercent}%`,
    `Installments Completed: ${project.completedInstallments}/${project.installmentCount}`,
    `Installment Amount: ${formatFullCurrency(project.installmentAmount)}`,
    `Next Installment: ${project.nextInstallmentNumber || "Completed"}`,
    `Next Due Date: ${project.nextDueDate ? new Date(project.nextDueDate).toLocaleDateString() : "No payment due"}`,
    "",
    "PAYMENT HISTORY",
  ];

  if (!project.payments.length) {
    lines.push("No received payments recorded yet.");
  } else {
    project.payments.forEach((payment, index) => {
      lines.push(
        `${index + 1}. Installment #${payment.installmentNumber} | ` +
          `${formatFullCurrency(payment.amount)} | ` +
          `Transaction: ${payment.transactionRef || payment.id || "N/A"} | ` +
          `Date: ${payment.paidAt ? new Date(payment.paidAt).toLocaleString() : "N/A"} | ` +
          `Card: ${payment.cardLast4 ? `**** ${payment.cardLast4}` : "N/A"} | ` +
          `Remaining: ${formatFullCurrency(payment.pendingAfter)}`,
      );
    });
  }

  lines.push("", "Generated from SiteVision Construction Management System.");

  triggerRevenuePdfDownload(
    lines,
    `SiteVision_${safeRevenueFileName(project.projectName)}_Revenue_Statement.pdf`,
  );
}

function downloadPaymentReceiptPdf(project, payment) {
  const lines = [
    "SITEVISION - PAYMENT RECEIPT",
    "",
    `Project: ${project.projectName}`,
    `Project ID: ${project.projectId || "Not available"}`,
    `Client: ${project.clientName || payment.cardHolder || "Client"}`,
    `Payment Plan: ${getRevenuePlanLabel(project)}`,
    `Installment Number: ${payment.installmentNumber}`,
    `Amount Received: ${formatFullCurrency(payment.amount)}`,
    `Payment Percentage: ${payment.percentage || 0}%`,
    `Balance Before: ${formatFullCurrency(payment.pendingBefore)}`,
    `Balance After: ${formatFullCurrency(payment.pendingAfter)}`,
    `Transaction Reference: ${payment.transactionRef || payment.id || "N/A"}`,
    `Payment Status: ${payment.status || "completed"}`,
    `Paid At: ${payment.paidAt ? new Date(payment.paidAt).toLocaleString() : "Not available"}`,
    `Card Holder: ${payment.cardHolder || project.clientName || "Client"}`,
    `Card: ${payment.cardLast4 ? `**** ${payment.cardLast4}` : "Not available"}`,
    "",
    "Generated from SiteVision Construction Management System.",
  ];

  triggerRevenuePdfDownload(
    lines,
    `SiteVision_${safeRevenueFileName(project.projectName)}_Payment_${payment.installmentNumber || payment.id || "Receipt"}.pdf`,
  );
}

function RevenuePanel({
  revenueProjects,
  paymentHistory,
  materialReportPayments,
  clientMaterialReports = [],
  isLoading,
  refresh,
}) {
  const [selectedRevenueProject, setSelectedRevenueProject] = useState(null);

  const projectRevenueCards = useMemo(() => {
    const cards = [];
    const representedRequestIds = new Set();
    const representedReportIds = new Set();

    materialReportPayments.forEach((plan) => {
      const totalAmount = Number(plan.totalAmount || 0);
      const paidAmount = Number(plan.paidAmount || 0);
      const remainingAmount = Math.max(
        0,
        Number(
          plan.remainingAmount !== undefined && plan.remainingAmount !== null
            ? plan.remainingAmount
            : totalAmount - paidAmount,
        ),
      );

      const paymentPlan = plan.paymentPlan || "full";
      const installmentCount = Number(
        plan.installmentCount ||
          (paymentPlan === "half" ? 2 : paymentPlan === "full" ? 1 : 0),
      );

      if (plan.projectRequestId)
        representedRequestIds.add(String(plan.projectRequestId));
      if (plan.reportId) representedReportIds.add(String(plan.reportId));

      cards.push({
        key: `report-${plan.reportId || plan.paymentPlanId}`,
        projectId: plan.projectRequestId || plan.reportId,
        reportId: plan.reportId,
        projectName: plan.projectTitle || plan.reportTitle || "Project",
        reportTitle: plan.reportTitle || "Material Quotation Report",
        clientName: plan.clientName || "Client",
        supervisorName: plan.supervisorName || "Not assigned",
        totalAmount,
        paidAmount,
        remainingAmount,
        paymentPlan,
        installmentCount,
        completedInstallments: Number(plan.completedInstallments || 0),
        installmentAmount: Number(plan.installmentAmount || 0),
        nextInstallmentNumber: plan.nextInstallmentNumber || null,
        nextDueDate: plan.nextDueDate || null,
        paymentStatus: plan.paymentStatus || "not_started",
        payments: (Array.isArray(plan.payments) ? plan.payments : []).map(
          normalizeRevenuePayment,
        ),
      });
    });

    clientMaterialReports
      .filter((report) => normalizeStatus(report.status) === "accepted")
      .forEach((report) => {
        const requestId = report.projectRequestId;
        const reportId = report.id;
        if (
          (requestId && representedRequestIds.has(String(requestId))) ||
          (reportId && representedReportIds.has(String(reportId)))
        ) {
          return;
        }

        const totalAmount = Number(report.totalAmount || 0);
        cards.push({
          key: `accepted-report-${reportId || requestId}`,
          projectId: requestId || reportId,
          reportId,
          projectName: report.projectTitle || report.title || "Project",
          reportTitle: report.title || "Material Quotation Report",
          clientName: report.clientName || "Client",
          supervisorName: report.supervisorName || "Not assigned",
          totalAmount,
          paidAmount: 0,
          remainingAmount: totalAmount,
          paymentPlan: "not_selected",
          installmentCount: 0,
          completedInstallments: 0,
          installmentAmount: 0,
          nextInstallmentNumber: null,
          nextDueDate: null,
          paymentStatus: "awaiting_payment",
          payments: [],
        });
      });

    if (cards.length > 0) return cards;

    return revenueProjects.map((project) => {
      const relatedPayments = paymentHistory
        .filter(
          (payment) =>
            String(payment.projectId || payment.projectKey || "") ===
            String(project.key || ""),
        )
        .map(normalizeRevenuePayment);

      const totalAmount = Number(project.budget || 0);
      const paidAmount = Number(project.paidAmount || 0);

      return {
        key: `project-${project.key}`,
        projectId: project.key,
        reportId: null,
        projectName: project.projectName || "Project",
        reportTitle: "Project Revenue",
        clientName: project.clientName || "Client",
        supervisorName: "Not assigned",
        totalAmount,
        paidAmount,
        remainingAmount: Math.max(
          0,
          Number(project.pendingAmount ?? totalAmount - paidAmount),
        ),
        paymentPlan: "full",
        installmentCount: Math.max(1, relatedPayments.length),
        completedInstallments: relatedPayments.length,
        installmentAmount: relatedPayments[0]?.amount || totalAmount,
        nextInstallmentNumber: null,
        nextDueDate: null,
        paymentStatus:
          totalAmount > 0 && paidAmount >= totalAmount
            ? "fully_paid"
            : "in_progress",
        payments: relatedPayments,
      };
    });
  }, [
    materialReportPayments,
    clientMaterialReports,
    revenueProjects,
    paymentHistory,
  ]);

  const totalProjectValue = projectRevenueCards.reduce(
    (total, project) => total + Number(project.totalAmount || 0),
    0,
  );

  const totalReceived = projectRevenueCards.reduce(
    (total, project) => total + Number(project.paidAmount || 0),
    0,
  );

  const totalOutstanding = projectRevenueCards.reduce(
    (total, project) => total + Number(project.remainingAmount || 0),
    0,
  );

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Revenue & Procurement Finance
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-400">
              Company revenue is calculated project by project from the final
              accepted project amount and the client payments recorded in the
              database.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
          >
            <RefreshCcw size={17} /> Refresh Revenue
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <RevenueSummaryCard
            label="Total Project Value"
            value={totalProjectValue}
            note={`${projectRevenueCards.length} project${projectRevenueCards.length === 1 ? "" : "s"} under the company`}
            tone="blue"
          />
          <RevenueSummaryCard
            label="Total Received"
            value={totalReceived}
            note="Total amount already paid by clients"
            tone="emerald"
          />
          <RevenueSummaryCard
            label="Total Outstanding"
            value={totalOutstanding}
            note="Remaining amount still receivable from clients"
            tone="amber"
          />
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-white">
            Project-wise Revenue
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select a project to view its final price, received amount,
            outstanding balance, payment plan, installment history, and
            downloadable receipts.
          </p>
        </div>

        {isLoading && <LoadingState title="Loading project revenue..." />}

        {!isLoading && projectRevenueCards.length === 0 && (
          <EmptyState title="No project revenue records found yet." />
        )}

        {!isLoading && projectRevenueCards.length > 0 && (
          <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
            {projectRevenueCards.map((project) => {
              const paidPercent =
                project.totalAmount > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (project.paidAmount / project.totalAmount) * 100,
                      ),
                    )
                  : 0;

              return (
                <button
                  key={project.key}
                  type="button"
                  onClick={() => setSelectedRevenueProject(project)}
                  className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60 hover:shadow-xl hover:shadow-black/20"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                        Project #{project.projectId || "-"}
                      </p>
                      <h3 className="mt-2 truncate text-xl font-extrabold text-white">
                        {project.projectName}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Client: {project.clientName}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-300">
                      {getRevenuePlanLabel(project)}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <RevenueMetric
                      label="Project Price"
                      value={project.totalAmount}
                      tone="slate"
                    />
                    <RevenueMetric
                      label="Received"
                      value={project.paidAmount}
                      tone="emerald"
                    />
                    <RevenueMetric
                      label="Outstanding"
                      value={project.remainingAmount}
                      tone="amber"
                    />
                  </div>

                  <div className="mt-5">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="text-slate-400">Payment progress</span>
                      <span className="font-extrabold text-emerald-400">
                        {paidPercent}%
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${paidPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      Installments: {project.completedInstallments}/
                      {project.installmentCount}
                    </span>
                    <span className="font-bold text-amber-400">
                      Click for details
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedRevenueProject && (
        <Modal
          title={`${selectedRevenueProject.projectName} Revenue Details`}
          close={() => setSelectedRevenueProject(null)}
        >
          <ProjectRevenueDetails project={selectedRevenueProject} />
        </Modal>
      )}
    </section>
  );
}

function ProjectRevenueDetails({ project }) {
  const paidPercent =
    project.totalAmount > 0
      ? Math.min(
          100,
          Math.round((project.paidAmount / project.totalAmount) * 100),
        )
      : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              Project #{project.projectId || "-"}
            </p>
            <h3 className="mt-2 text-2xl font-extrabold text-white">
              {project.projectName}
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Client: {project.clientName} · Supervisor:{" "}
              {project.supervisorName}
            </p>
          </div>
          <StatusBadge status={project.paymentStatus} />
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <RevenueMetric
            label="Full Project Price"
            value={project.totalAmount}
            tone="slate"
          />
          <RevenueMetric
            label="Client Paid"
            value={project.paidAmount}
            tone="emerald"
          />
          <RevenueMetric
            label="Client Still Owes"
            value={project.remainingAmount}
            tone="amber"
          />
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-slate-400">Payment completion</span>
            <span className="font-extrabold text-emerald-400">
              {paidPercent}%
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${paidPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
              Payment Plan
            </p>
            <h4 className="mt-2 text-xl font-extrabold text-white">
              {getRevenuePlanLabel(project)}
            </h4>
          </div>
          <CreditCard className="text-blue-300" size={28} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FinanceDetail
            label="Installment amount"
            value={formatFullCurrency(project.installmentAmount)}
          />
          <FinanceDetail
            label="Completed installments"
            value={`${project.completedInstallments}/${project.installmentCount}`}
          />
          <FinanceDetail
            label="Next installment"
            value={project.nextInstallmentNumber || "Completed"}
          />
          <FinanceDetail
            label="Next due date"
            value={
              project.nextDueDate
                ? new Date(project.nextDueDate).toLocaleDateString()
                : "No payment due"
            }
          />
        </div>
      </div>

      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h4 className="text-xl font-extrabold text-white">
              Received Payments
            </h4>
            <p className="mt-1 text-sm text-slate-400">
              Every recorded client payment for this project is listed below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadProjectRevenuePdf(project)}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-black transition hover:bg-amber-400"
          >
            <Download size={16} /> Download Revenue PDF
          </button>
        </div>

        {project.payments.length === 0 ? (
          <EmptyState title="No individual payment records found yet." />
        ) : (
          <div className="space-y-3">
            {project.payments.map((payment, index) => (
              <div
                key={payment.id || `${project.key}-${index}`}
                className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4"
              >
                <div className="grid gap-4 md:grid-cols-[0.7fr_1fr_1fr_1.3fr_auto] md:items-center">
                  <div>
                    <p className="text-xs text-slate-500">Installment</p>
                    <p className="mt-1 font-extrabold text-white">
                      #{payment.installmentNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Amount received</p>
                    <p className="mt-1 font-extrabold text-emerald-400">
                      {formatFullCurrency(payment.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Balance after</p>
                    <p className="mt-1 font-extrabold text-amber-400">
                      {formatFullCurrency(payment.pendingAfter)}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">Transaction</p>
                    <p className="mt-1 break-all text-sm font-bold text-white">
                      {payment.transactionRef || payment.id || "N/A"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {payment.paidAt
                        ? new Date(payment.paidAt).toLocaleString()
                        : "Date unavailable"}
                      {payment.cardLast4
                        ? ` · Card **** ${payment.cardLast4}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadPaymentReceiptPdf(project, payment)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <Download size={15} /> Receipt PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RevenueSummaryCard({
  label,
  value,
  note,
  tone = "slate",
  compact = false,
}) {
  const toneClasses = {
    emerald: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    blue: "border-blue-500/20 bg-blue-500/10 text-blue-400",
    amber: "border-amber-500/20 bg-amber-500/10 text-amber-400",
    rose: "border-rose-500/20 bg-rose-500/10 text-rose-400",
    violet: "border-violet-500/20 bg-violet-500/10 text-violet-400",
    orange: "border-orange-500/20 bg-orange-500/10 text-orange-400",
    slate: "border-slate-800 bg-[#0B1120] text-slate-400",
  };

  return (
    <div
      className={`rounded-3xl border p-5 ${toneClasses[tone] || toneClasses.slate}`}
    >
      <p className="text-xs font-bold uppercase tracking-[0.2em]">{label}</p>
      <h3
        className={`${compact ? "text-2xl" : "text-3xl"} mt-3 font-extrabold text-white`}
      >
        {formatCompactCurrency(value)}
      </h3>
      <p className="mt-2 text-sm opacity-90">{note}</p>
    </div>
  );
}

function RevenueMetric({ label, value, tone = "slate" }) {
  const textClass =
    {
      emerald: "text-emerald-400",
      amber: "text-amber-400",
      blue: "text-blue-400",
      rose: "text-rose-400",
      violet: "text-violet-400",
      slate: "text-white",
    }[tone] || "text-white";

  return (
    <div className="bg-slate-950/90 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-1 font-extrabold ${textClass}`}>
        {formatCompactCurrency(value)}
      </p>
    </div>
  );
}

function FinanceDetail({ label, value }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-extrabold capitalize text-white">
        {value}
      </p>
    </div>
  );
}

function SupervisorsPanel({
  supervisors,
  projects,
  siteVisitRequests,
  siteVisitSupervisorSelections,
  setSiteVisitSupervisorSelections,
  assignSiteVisit,
  form,
  setForm,
  submit,
  status,
  refresh,
  onSendToSuppliers,
}) {
  const [selectedSiteVisitReport, setSelectedSiteVisitReport] = useState(null);

  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const activeSupervisors = useMemo(
    () =>
      supervisors.filter((supervisor) => {
        const supervisorStatus = normalizeStatus(supervisor.status || "active");
        return !["inactive", "disabled", "suspended"].includes(
          supervisorStatus,
        );
      }),
    [supervisors],
  );

  const unassignedSiteVisitRequests = useMemo(
    () =>
      siteVisitRequests.filter(
        (request) =>
          !request.assignedSiteVisitSupervisorId &&
          !request.assignedSiteVisitSupervisorName,
      ),
    [siteVisitRequests],
  );

  const assignedSiteVisitRequests = useMemo(
    () =>
      siteVisitRequests.filter(
        (request) =>
          request.assignedSiteVisitSupervisorId ||
          request.assignedSiteVisitSupervisorName,
      ),
    [siteVisitRequests],
  );

  const getSupervisorAssignedProjectCount = (supervisor) => {
    const assignmentKeys = new Set();

    assignedSiteVisitRequests.forEach((request) => {
      if (
        String(request.assignedSiteVisitSupervisorId || "") ===
        String(supervisor.id)
      ) {
        assignmentKeys.add(`request:${request.id}`);
      }
    });

    projects.forEach((project) => {
      if (
        String(project.assignedSupervisorId || "") === String(supervisor.id)
      ) {
        assignmentKeys.add(
          project.requestId
            ? `request:${project.requestId}`
            : `project:${project.id}`,
        );
      }
    });

    return Math.max(
      Number(supervisor.assignedProjectsCount || 0),
      assignmentKeys.size,
    );
  };

  const setRequestSupervisorSelection = (requestId, supervisorId) => {
    setSiteVisitSupervisorSelections((previous) => ({
      ...previous,
      [requestId]: supervisorId,
    }));
  };

  const getRequestSupervisorDisplay = (request) => {
    if (!request.assignedSiteVisitSupervisorName) {
      return "Not assigned";
    }

    return `${request.assignedSiteVisitSupervisorName}${
      request.assignedSiteVisitSupervisorEmail
        ? ` - ${request.assignedSiteVisitSupervisorEmail}`
        : ""
    }`;
  };

  const ProjectInformation = ({ request }) => (
    <div>
      <p className="text-sm font-bold text-amber-400">{request.clientName}</p>
      <h4 className="mt-1 text-xl font-extrabold text-white">
        {request.title}
      </h4>
      <div className="mt-3 grid gap-2 text-sm text-slate-400 md:grid-cols-2">
        <p>Project ID: #{request.id}</p>
        <p>Location: {request.location || "Not specified"}</p>
        <p>Type: {request.projectType || "Not specified"}</p>
        <p>Site Size: {request.siteSize || "Not specified"}</p>
        <p>Floors: {request.numberOfFloors || "Not specified"}</p>
        <p className="capitalize">Status: {request.status}</p>
        <p className="capitalize">
          Visit Status: {request.visitStatus || "not assigned"}
        </p>
      </div>
    </div>
  );

  const handleSendReportToSupplier = (request) => {
    setSelectedSiteVisitReport(null);
    onSendToSuppliers?.(request);
  };

  return (
    <>
      <section className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                Supervisors
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Create company supervisor accounts and manage project site-visit
                assignments from one place.
              </p>
            </div>

            <button
              type="button"
              onClick={refresh}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
            >
              <RefreshCcw size={17} /> Refresh
            </button>
          </div>

          {status?.message && (
            <div
              className={`mb-5 rounded-2xl border p-4 text-sm font-bold ${
                status.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/30 bg-red-500/10 text-red-300"
              }`}
            >
              {status.message}
            </div>
          )}

          <form
            onSubmit={submit}
            className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <input
              type="text"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Supervisor name"
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              required
            />
            <input
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="Supervisor email"
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              required
            />
            <input
              type="password"
              value={form.password}
              onChange={(event) => update("password", event.target.value)}
              placeholder="Supervisor password"
              className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              required
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
            >
              Add Supervisor
            </button>
          </form>
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                Active Supervisors
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Active company supervisors and their current assigned project
                count.
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
              {activeSupervisors.length} Active
            </span>
          </div>

          {activeSupervisors.length === 0 ? (
            <EmptyState title="No active supervisors found. Add your first supervisor above." />
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              {activeSupervisors.map((supervisor) => {
                const assignedProjectCount =
                  getSupervisorAssignedProjectCount(supervisor);

                return (
                  <div
                    key={supervisor.id}
                    className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-extrabold text-white">
                          {supervisor.name}
                        </h4>
                        <p className="mt-1 text-sm text-amber-400">
                          {supervisor.email}
                        </p>
                      </div>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300">
                        Active
                      </span>
                    </div>

                    <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                        Assigned Projects
                      </p>
                      <p className="mt-1 text-3xl font-black text-white">
                        {assignedProjectCount}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                Site Visit Assignment
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Only accepted projects that do not yet have a site-visit
                supervisor are shown here.
              </p>
            </div>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-300">
              {unassignedSiteVisitRequests.length} Unassigned
            </span>
          </div>

          {unassignedSiteVisitRequests.length === 0 ? (
            <EmptyState title="No unassigned site-visit projects are waiting for a supervisor." />
          ) : (
            <div className="grid gap-5">
              {unassignedSiteVisitRequests.map((request) => (
                <div
                  key={request.id}
                  className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
                >
                  <div className="mb-4 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
                    <ProjectInformation request={request} />
                    <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                      Awaiting Supervisor
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-[1fr_auto]">
                    <select
                      value={siteVisitSupervisorSelections[request.id] || ""}
                      onChange={(event) =>
                        setRequestSupervisorSelection(
                          request.id,
                          event.target.value,
                        )
                      }
                      className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-amber-500"
                    >
                      <option value="">Select supervisor for site visit</option>
                      {activeSupervisors.map((supervisor) => (
                        <option key={supervisor.id} value={supervisor.id}>
                          {supervisor.name} - {supervisor.email}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      disabled={
                        !siteVisitSupervisorSelections[request.id] ||
                        activeSupervisors.length === 0
                      }
                      onClick={() => assignSiteVisit(request.id)}
                      className="rounded-2xl bg-amber-500 px-6 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Assign Site Visit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-[2rem] border border-emerald-500/20 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-white">
                Assigned Site Visits
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Assigned projects stay here. When the supervisor submits the
                site visit, open the report here and send it to one or many
                suppliers.
              </p>
            </div>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
              {assignedSiteVisitRequests.length} Assigned
            </span>
          </div>

          {assignedSiteVisitRequests.length === 0 ? (
            <EmptyState title="No site visits have been assigned yet." />
          ) : (
            <div className="grid gap-5">
              {assignedSiteVisitRequests.map((request) => {
                const selectedReplacement =
                  siteVisitSupervisorSelections[request.id] || "";
                const replacementSupervisors = activeSupervisors.filter(
                  (supervisor) =>
                    String(supervisor.id) !==
                    String(request.assignedSiteVisitSupervisorId || ""),
                );
                const hasSiteVisitReport = Boolean(request.siteVisitNote);

                return (
                  <div
                    key={request.id}
                    className="rounded-3xl border border-emerald-500/20 bg-[#0B1120] p-5"
                  >
                    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
                      <div>
                        <ProjectInformation request={request} />

                        <div className="mt-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-300">
                            Current Site Visit Supervisor
                          </p>
                          <p className="mt-2 font-extrabold text-white">
                            {getRequestSupervisorDisplay(request)}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3">
                          {hasSiteVisitReport ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedSiteVisitReport(request)
                              }
                              className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-extrabold text-emerald-300 transition hover:bg-emerald-500 hover:text-black"
                            >
                              <FileText size={17} /> View Supervisor Site Visit
                              Report
                            </button>
                          ) : (
                            <span className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-3 text-sm font-bold text-slate-500">
                              Supervisor site visit report not submitted yet
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                        <p className="text-sm font-extrabold text-white">
                          Change Supervisor
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Select another active supervisor and save the new
                          assignment.
                        </p>

                        <select
                          value={selectedReplacement}
                          onChange={(event) =>
                            setRequestSupervisorSelection(
                              request.id,
                              event.target.value,
                            )
                          }
                          className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-amber-500"
                        >
                          <option value="">
                            Select a different supervisor
                          </option>
                          {replacementSupervisors.map((supervisor) => (
                            <option key={supervisor.id} value={supervisor.id}>
                              {supervisor.name} - {supervisor.email}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={!selectedReplacement}
                          onClick={() =>
                            assignSiteVisit(request.id, selectedReplacement)
                          }
                          className="mt-3 w-full rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300 transition hover:bg-amber-500 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Change Supervisor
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

      {selectedSiteVisitReport && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedSiteVisitReport(null);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-[2rem] border border-slate-700 bg-[#070B14] p-5 shadow-2xl shadow-black/60 md:p-7">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                  Project #{selectedSiteVisitReport.id}
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">
                  {selectedSiteVisitReport.title}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Supervisor site visit report and required material details
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSiteVisitReport(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-300 transition hover:border-red-500 hover:text-red-400"
                aria-label="Close site visit report"
              >
                <X size={18} />
              </button>
            </div>

            <SiteVisitReportCard
              request={selectedSiteVisitReport}
              onSendToSuppliers={handleSendReportToSupplier}
            />
          </div>
        </div>
      )}
    </>
  );
}

function AssignSupervisorForm({
  project,
  supervisors,
  form,
  setForm,
  submit,
  status,
}) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form onSubmit={submit} className="space-y-4">
      {status?.message && (
        <div
          className={`rounded-2xl border p-4 text-sm font-bold ${
            status.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {status.message}
        </div>
      )}

      <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
        <p className="text-sm text-slate-400">Project</p>
        <h3 className="mt-1 text-xl font-extrabold text-white">
          {project.name}
        </h3>
        <p className="mt-1 text-sm text-amber-400">{project.client}</p>
      </div>

      <input type="hidden" value={form.projectId} readOnly />

      <select
        value={form.supervisorId}
        onChange={(event) => update("supervisorId", event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      >
        <option value="">Select supervisor</option>
        {supervisors.map((supervisor) => (
          <option key={supervisor.id} value={supervisor.id}>
            {supervisor.name} - {supervisor.email}
          </option>
        ))}
      </select>

      {supervisors.length === 0 && (
        <p className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
          No supervisors found. Add a supervisor first from the Supervisors
          section.
        </p>
      )}

      <button
        type="submit"
        disabled={supervisors.length === 0}
        className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
      >
        Assign Supervisor
      </button>
    </form>
  );
}

function SuppliersPanel({
  suppliers,
  selectedSupplierReport,
  selectedSupplierIds,
  toggleSupplierSelection,
  supplierSendMessage,
  setSupplierSendMessage,
  supplierSendStatus,
  sendReportToSelectedSuppliers,
  setActiveModule,
}) {
  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Suppliers</h2>
          <p className="mt-1 text-sm text-slate-400">
            Select one or many hardware suppliers and send the supervisor
            report.
          </p>
        </div>
      </div>

      {selectedSupplierReport ? (
        <div className="mb-6 rounded-3xl border border-amber-500/20 bg-amber-500/10 p-5">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-amber-400">
            Selected Supervisor Report
          </p>

          <h3 className="mt-2 text-2xl font-extrabold text-white">
            {selectedSupplierReport.title}
          </h3>

          <p className="mt-2 text-sm text-slate-300">
            Location:{" "}
            <span className="font-bold text-white">
              {selectedSupplierReport.location || "Not specified"}
            </span>
          </p>

          <p className="mt-1 text-sm text-slate-300">
            Material rows:{" "}
            <span className="font-bold text-white">
              {selectedSupplierReport.stageMaterials?.filter(
                (item) => !item.noMaterialRequired,
              ).length || 0}
            </span>
          </p>

          <textarea
            value={supplierSendMessage}
            onChange={(event) => setSupplierSendMessage(event.target.value)}
            rows="3"
            className="mt-4 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
            placeholder="Message to supplier"
          />

          {supplierSendStatus.text && (
            <div
              className={`mt-4 rounded-2xl border p-4 text-sm font-bold ${
                supplierSendStatus.type === "success"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-red-500/30 bg-red-500/10 text-red-300"
              }`}
            >
              {supplierSendStatus.text}
            </div>
          )}
        </div>
      ) : (
        <div className="mb-6 rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5 text-sm text-blue-200">
          Go to <strong>Supervisors → Assigned Site Visits</strong>, open the
          supervisor site visit report, and click{" "}
          <strong>Send Report to Supplier</strong>.
        </div>
      )}

      {suppliers.length === 0 ? (
        <EmptyState title="No registered hardware suppliers found." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {suppliers.map((supplier) => {
            const supplierId = Number(supplier.id);
            const isSelected = selectedSupplierIds.includes(supplierId);

            return (
              <button
                key={supplier.id}
                type="button"
                onClick={() => toggleSupplierSelection(supplierId)}
                className={`rounded-3xl border p-5 text-left transition ${
                  isSelected
                    ? "border-amber-500 bg-amber-500/10 shadow-lg shadow-amber-500/10"
                    : "border-slate-800 bg-[#0B1120] hover:border-amber-500/40"
                }`}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-extrabold text-white">
                      {supplier.title || supplier.supplierName || "Supplier"}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-400">
                      {supplier.description || "Registered hardware supplier"}
                    </p>
                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? "border-amber-500 bg-amber-500 text-black"
                        : "border-slate-600"
                    }`}
                  >
                    {isSelected ? "✓" : ""}
                  </span>
                </div>

                <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400">
                  {supplier.status || supplier.supplierType || "Available"}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          disabled={!selectedSupplierReport || selectedSupplierIds.length === 0}
          onClick={sendReportToSelectedSuppliers}
          className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send Report to Selected Supplier(s)
        </button>

        <button
          type="button"
          onClick={() => setActiveModule("requests")}
          className="rounded-xl border border-slate-700 px-5 py-3 font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
        >
          Back to Client Requests
        </button>
      </div>
    </section>
  );
}
function SupplierQuotationsPanel({
  quotes,
  clientMaterialReports,
  status,
  refresh,
  acceptPrimaryQuote,
  decideItem,
  projectRequests,
  clientReportForm,
  setClientReportForm,
  sendReportToClient,
  sendAcceptedReportToSuppliers,
  supervisors,
  activeProjects = [],
}) {
  const [selectedBuilderProjectId, setSelectedBuilderProjectId] = useState("");
  const [selectedAcceptedProjectId, setSelectedAcceptedProjectId] =
    useState("");
  const [isSelectingPrimary, setIsSelectingPrimary] = useState("");
  const [isAllocatingBackup, setIsAllocatingBackup] = useState("");

  const isProjectApprovedForReport = (report) =>
    activeProjects.some(
      (project) =>
        String(project.requestId || project.request_id || "") ===
        String(report.projectRequestId || report.project_request_id || ""),
    );

  const projectGroups = useMemo(() => {
    const groups = new Map();

    (quotes || []).forEach((quote) => {
      const key = String(quote.projectRequestId || "");
      if (!key) return;

      if (!groups.has(key)) {
        groups.set(key, {
          projectRequestId: quote.projectRequestId,
          title: quote.title || "Project",
          projectLocation: quote.projectLocation || "",
          quotes: [],
        });
      }

      groups.get(key).quotes.push(quote);
    });

    return [...groups.values()].map((group) => ({
      ...group,
      primaryQuote:
        group.quotes.find(
          (quote) =>
            normalizeStatus(quote.quoteStatus) === "accepted" ||
            quote.isPrimarySupplier === true,
        ) || null,
    }));
  }, [quotes]);

  const incomingProjectGroups = useMemo(
    () =>
      projectGroups
        .filter((group) => !group.primaryQuote)
        .map((group) => ({
          ...group,
          quotes: group.quotes.filter(
            (quote) => normalizeStatus(quote.quoteStatus) === "submitted",
          ),
        }))
        .filter((group) => group.quotes.length > 0),
    [projectGroups],
  );

  const acceptedProjectGroups = useMemo(
    () => projectGroups.filter((group) => Boolean(group.primaryQuote)),
    [projectGroups],
  );

  const latestCompletedReports = useMemo(() => {
    const reportMap = new Map();

    (clientMaterialReports || []).forEach((report) => {
      const key = String(report.projectRequestId || report.id || "");
      const existing = reportMap.get(key);
      const existingRevision = Number(existing?.revisionNumber || 0);
      const currentRevision = Number(report.revisionNumber || 0);

      if (!existing || currentRevision >= existingRevision) {
        reportMap.set(key, report);
      }
    });

    return [...reportMap.values()];
  }, [clientMaterialReports]);

  const completedRequestIds = useMemo(
    () =>
      new Set(
        latestCompletedReports.map((report) => String(report.projectRequestId)),
      ),
    [latestCompletedReports],
  );

  const builderProjectGroups = useMemo(
    () =>
      acceptedProjectGroups.filter(
        (group) => !completedRequestIds.has(String(group.projectRequestId)),
      ),
    [acceptedProjectGroups, completedRequestIds],
  );

  const getRequestRecord = (projectRequestId) =>
    (projectRequests || []).find(
      (request) => String(request.id) === String(projectRequestId),
    ) || null;

  const getAssignedSupervisor = (projectRequestId) => {
    const request = getRequestRecord(projectRequestId);
    const assignedId =
      request?.assignedSiteVisitSupervisorId ||
      request?.siteVisitSupervisorId ||
      request?.raw?.assigned_site_visit_supervisor_id ||
      request?.raw?.site_visit_supervisor_id ||
      null;

    const matchedSupervisor = (supervisors || []).find(
      (supervisor) =>
        String(supervisor.id) === String(assignedId) ||
        String(supervisor.userId) === String(assignedId),
    );

    return {
      request,
      id:
        matchedSupervisor?.userId || matchedSupervisor?.id || assignedId || "",
      name:
        matchedSupervisor?.name ||
        request?.assignedSiteVisitSupervisorName ||
        request?.siteVisitSupervisorName ||
        "Not assigned",
      email:
        matchedSupervisor?.email ||
        request?.assignedSiteVisitSupervisorEmail ||
        request?.siteVisitSupervisorEmail ||
        "",
    };
  };

  const getProjectMaterialRows = (group) => {
    const itemsByMaterial = new Map();

    (group?.quotes || []).forEach((quote) => {
      (quote.quoteItems || []).forEach((item) => {
        const key = String(item.stageMaterialId || item.id || "");
        if (!key) return;

        if (!itemsByMaterial.has(key)) {
          itemsByMaterial.set(key, {
            stageMaterialId: item.stageMaterialId,
            stageOrder: Number(item.stageOrder || 0),
            stageName: item.stageName || "Construction Stage",
            itemName: item.itemName || "Material",
            unit: item.unit || "",
            requestedQuantity: Number(item.requestedQuantity || 0),
            quoteItems: [],
          });
        }

        const row = itemsByMaterial.get(key);
        row.requestedQuantity = Math.max(
          row.requestedQuantity,
          Number(item.requestedQuantity || 0),
        );
        row.quoteItems.push({ ...item, quote });
      });
    });

    return [...itemsByMaterial.values()]
      .map((row) => {
        const acceptedAllocations = row.quoteItems.filter(
          ({ decision }) => normalizeStatus(decision) === "accepted",
        );
        const allocatedQuantity = acceptedAllocations.reduce(
          (total, item) =>
            total +
            Number(item.selectedNowQuantity || 0) +
            Number(item.selectedLaterQuantity || 0),
          0,
        );
        const remainingQuantity = Math.max(
          0,
          Number(row.requestedQuantity || 0) - allocatedQuantity,
        );
        const primaryAllocation = acceptedAllocations.find(
          (item) =>
            Number(item.quote.quoteId) === Number(group.primaryQuote?.quoteId),
        );
        const backupAllocations = acceptedAllocations.filter(
          (item) =>
            Number(item.quote.quoteId) !== Number(group.primaryQuote?.quoteId),
        );

        const backupCandidates = row.quoteItems
          .filter((item) => {
            if (
              Number(item.quote.quoteId) === Number(group.primaryQuote?.quoteId)
            ) {
              return false;
            }

            const availability = normalizeStatus(item.availabilityStatus);
            if (["cannot_supply", "cannot"].includes(availability))
              return false;

            const alreadySelected =
              Number(item.selectedNowQuantity || 0) +
              Number(item.selectedLaterQuantity || 0);
            const available =
              Number(item.availableNowQuantity || 0) +
              Number(item.deliverLaterQuantity || 0);

            return available - alreadySelected > 0.000001;
          })
          .sort((a, b) => Number(a.unitPrice || 0) - Number(b.unitPrice || 0));

        return {
          ...row,
          acceptedAllocations,
          allocatedQuantity,
          remainingQuantity,
          primaryAllocation,
          backupAllocations,
          backupCandidates,
          isComplete: remainingQuantity <= 0.000001,
        };
      })
      .sort(
        (a, b) =>
          Number(a.stageOrder || 0) - Number(b.stageOrder || 0) ||
          String(a.itemName).localeCompare(String(b.itemName)),
      );
  };

  const getMaterialSubtotal = (group) =>
    getProjectMaterialRows(group).reduce(
      (grandTotal, row) =>
        grandTotal +
        row.acceptedAllocations.reduce((total, item) => {
          const quantity =
            Number(item.selectedNowQuantity || 0) +
            Number(item.selectedLaterQuantity || 0);
          return total + quantity * Number(item.unitPrice || 0);
        }, 0),
      0,
    );

  const openBuilderProject = (group) => {
    const supervisor = getAssignedSupervisor(group.projectRequestId);
    const isSameProject =
      String(clientReportForm.projectRequestId || "") ===
      String(group.projectRequestId);

    setSelectedBuilderProjectId(String(group.projectRequestId));
    setClientReportForm((prev) => ({
      projectRequestId: group.projectRequestId,
      supervisorUserId: supervisor.id,
      title: "Material Quotation Report",
      estimatedWorkingDays: isSameProject ? prev.estimatedWorkingDays : "",
      companyNote: isSameProject ? prev.companyNote : "",
      charges: isSameProject
        ? prev.charges || [createClientReportCharge()]
        : [createClientReportCharge()],
    }));
  };

  const updateClientReportForm = (field, value) => {
    setClientReportForm((prev) => ({ ...prev, [field]: value }));
  };

  const addCompanyCharge = () => {
    setClientReportForm((prev) => ({
      ...prev,
      charges: [...(prev.charges || []), createClientReportCharge()],
    }));
  };

  const updateCompanyCharge = (chargeId, field, value) => {
    setClientReportForm((prev) => ({
      ...prev,
      charges: (prev.charges || []).map((charge) =>
        charge.id === chargeId
          ? {
              ...charge,
              [field]:
                field === "quantity" || field === "unitDays"
                  ? String(Math.max(1, Math.floor(Number(value || 1))))
                  : value,
            }
          : charge,
      ),
    }));
  };

  const removeCompanyCharge = (chargeId) => {
    setClientReportForm((prev) => ({
      ...prev,
      charges:
        (prev.charges || []).length <= 1
          ? [createClientReportCharge()]
          : prev.charges.filter((charge) => charge.id !== chargeId),
    }));
  };

  const handleAcceptPrimary = async (quote) => {
    setIsSelectingPrimary(String(quote.quoteId));
    try {
      await acceptPrimaryQuote(quote);
    } finally {
      setIsSelectingPrimary("");
    }
  };

  const allocateBackupSupplier = async (materialRow, candidate) => {
    if (!materialRow || !candidate || materialRow.remainingQuantity <= 0)
      return;

    const key = `${materialRow.stageMaterialId}:${candidate.id}`;
    setIsAllocatingBackup(key);

    try {
      const existingNow = Number(candidate.selectedNowQuantity || 0);
      const existingLater = Number(candidate.selectedLaterQuantity || 0);
      const availableNowRemaining = Math.max(
        0,
        Number(candidate.availableNowQuantity || 0) - existingNow,
      );
      const availableLaterRemaining = Math.max(
        0,
        Number(candidate.deliverLaterQuantity || 0) - existingLater,
      );

      const addNow = Math.min(
        materialRow.remainingQuantity,
        availableNowRemaining,
      );
      const addLater = Math.min(
        Math.max(0, materialRow.remainingQuantity - addNow),
        availableLaterRemaining,
      );

      await decideItem(candidate, "accepted", {
        selectedNowQuantity: existingNow + addNow,
        selectedLaterQuantity: existingLater + addLater,
        companyNote: `Backup allocation for ${materialRow.itemName}.`,
      });
    } finally {
      setIsAllocatingBackup("");
    }
  };

  const downloadFinalReport = (report) => {
    const lines = [
      "SITEVISION - FINAL MATERIAL BUDGET REPORT",
      "",
      `Project: ${report.projectTitle || report.title || "Project"}`,
      `Project Request ID: ${report.projectRequestId || "-"}`,
      `Report ID: ${report.id || "-"}`,
      `Client: ${report.clientName || "Client"}`,
      `Supervisor: ${report.supervisorName || "Not assigned"}`,
      `Report Title: ${report.title || "Material Quotation Report"}`,
      `Status: ${String(report.status || "sent").replaceAll("_", " ")}`,
      `Revision: ${report.revisionNumber || 1}`,
      `Estimated Working Days: ${report.estimatedWorkingDays || "Not specified"}`,
      `Sent At: ${report.sentAt ? new Date(report.sentAt).toLocaleString() : "Not available"}`,
      "",
      "MATERIAL ALLOCATIONS",
    ];

    (report.items || []).forEach((item, index) => {
      const selectedQuantity =
        Number(item.selectedNowQuantity || 0) +
        Number(item.selectedLaterQuantity || 0);
      lines.push(
        `${index + 1}. ${item.itemName} | ${item.stageName} | Supplier: ${item.supplierName} | Qty: ${selectedQuantity.toLocaleString()} ${item.unit || ""} | Unit: ${formatFullCurrency(item.unitPrice)} | Total: ${formatFullCurrency(item.lineTotal)}`,
      );
    });

    lines.push(
      "",
      `Material Subtotal: ${formatFullCurrency(report.materialSubtotal)}`,
    );
    lines.push("", "COMPANY ADDITIONAL CHARGES");

    if ((report.charges || []).length === 0) {
      lines.push("No additional charges.");
    } else {
      (report.charges || []).forEach((charge, index) => {
        lines.push(
          `${index + 1}. ${charge.chargeName || charge.charge_name || "Charge"} | Qty: ${Number(charge.quantity || 0).toLocaleString()} ${charge.unit || ""} | Unit: ${formatFullCurrency(charge.unitPrice || charge.unit_price)} | Total: ${formatFullCurrency(charge.lineTotal || charge.line_total)}`,
        );
      });
    }

    lines.push(
      "",
      `Company Charges: ${formatFullCurrency(report.additionalChargesTotal)}`,
      `FINAL PROJECT TOTAL: ${formatFullCurrency(report.totalAmount)}`,
    );

    if (report.companyNote)
      lines.push("", `Company Note: ${report.companyNote}`);
    if (report.clientNote) lines.push(`Client Note: ${report.clientNote}`);

    triggerRevenuePdfDownload(
      lines,
      `SiteVision_${safeRevenueFileName(report.projectTitle || report.title)}_Final_Report.pdf`,
    );
  };

  const selectedAcceptedGroup =
    acceptedProjectGroups.find(
      (group) => String(group.projectRequestId) === selectedAcceptedProjectId,
    ) || null;

  const selectedBuilderGroup = builderProjectGroups.find(
    (group) => String(group.projectRequestId) === selectedBuilderProjectId,
  );
  const selectedBuilderRows = selectedBuilderGroup
    ? getProjectMaterialRows(selectedBuilderGroup)
    : [];
  const selectedBuilderSupervisor = selectedBuilderGroup
    ? getAssignedSupervisor(selectedBuilderGroup.projectRequestId)
    : null;
  const selectedBuilderMaterialSubtotal = selectedBuilderGroup
    ? getMaterialSubtotal(selectedBuilderGroup)
    : 0;
  const additionalChargesTotal = (clientReportForm.charges || []).reduce(
    (total, charge) =>
      total +
      Number(charge.quantity || 0) *
        Number(charge.unitDays || 1) *
        Number(charge.unitPrice || 0),
    0,
  );
  const finalProjectTotal =
    selectedBuilderMaterialSubtotal + additionalChargesTotal;
  const selectedBuilderReady =
    selectedBuilderRows.length > 0 &&
    selectedBuilderRows.every((row) => row.isComplete) &&
    Boolean(clientReportForm.supervisorUserId);

  const submitFinalReport = async () => {
    if (!selectedBuilderReady) return;
    const sent = await sendReportToClient();
    if (sent) setSelectedBuilderProjectId("");
  };

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Supplier Quotations
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Only new project supplier quotation reports are shown here. Choose
              one complete quotation as the primary supplier for each project.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
          >
            <RefreshCcw size={17} /> Refresh
          </button>
        </div>

        {status.text && (
          <div
            className={`mb-5 rounded-2xl border p-4 text-sm font-bold ${
              status.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {status.text}
          </div>
        )}

        {incomingProjectGroups.length === 0 ? (
          <EmptyState title="No new supplier quotation projects are waiting for a primary supplier." />
        ) : (
          <div className="space-y-6">
            {incomingProjectGroups.map((group) => (
              <div
                key={group.projectRequestId}
                className="rounded-3xl border border-slate-800 bg-[#080E1D] p-5"
              >
                <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-start">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                      Project #{group.projectRequestId}
                    </p>
                    <h3 className="mt-1 text-2xl font-black text-white">
                      {group.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {group.projectLocation ||
                        "Project location not specified"}{" "}
                      · {group.quotes.length} supplier quotation
                      {group.quotes.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-amber-300">
                    Select Primary Supplier
                  </span>
                </div>

                <div className="grid gap-4 xl:grid-cols-2">
                  {group.quotes.map((quote) => {
                    const supplyableCount = (quote.quoteItems || []).filter(
                      (item) =>
                        !["cannot_supply", "cannot"].includes(
                          normalizeStatus(item.availabilityStatus),
                        ) &&
                        Number(item.availableNowQuantity || 0) +
                          Number(item.deliverLaterQuantity || 0) >
                          0,
                    ).length;

                    return (
                      <article
                        key={quote.quoteId}
                        className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                              {quote.supplierName}
                            </p>
                            <p className="mt-2 text-xl font-black text-white">
                              {formatFullCurrency(quote.totalAmount)}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              Covers {supplyableCount}/
                              {(quote.quoteItems || []).length} quoted material
                              rows
                            </p>
                          </div>
                          <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
                            {quote.quoteStatus}
                          </span>
                        </div>

                        <details className="group mt-4 rounded-xl border border-slate-800 bg-[#050A18]">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3 text-sm font-bold text-slate-200">
                            View Complete Supplier Report
                            <span className="text-slate-500 transition group-open:rotate-180">
                              ▼
                            </span>
                          </summary>
                          <div className="space-y-2 border-t border-slate-800 p-3">
                            {(quote.quoteItems || []).map((item) => {
                              const available =
                                Number(item.availableNowQuantity || 0) +
                                Number(item.deliverLaterQuantity || 0);
                              return (
                                <div
                                  key={item.id}
                                  className="grid gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs sm:grid-cols-[1.4fr_.8fr_.8fr_.8fr]"
                                >
                                  <div>
                                    <p className="font-extrabold text-white">
                                      {item.itemName}
                                    </p>
                                    <p className="text-slate-500">
                                      {item.stageName}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-slate-500">Required</p>
                                    <p className="font-bold text-white">
                                      {Number(
                                        item.requestedQuantity || 0,
                                      ).toLocaleString()}{" "}
                                      {item.unit}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-slate-500">Can Supply</p>
                                    <p
                                      className={
                                        available > 0
                                          ? "font-bold text-emerald-400"
                                          : "font-bold text-red-400"
                                      }
                                    >
                                      {available.toLocaleString()} {item.unit}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-slate-500">Unit Price</p>
                                    <p className="font-bold text-white">
                                      {formatFullCurrency(item.unitPrice)}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </details>

                        <button
                          type="button"
                          disabled={
                            isSelectingPrimary === String(quote.quoteId)
                          }
                          onClick={() => handleAcceptPrimary(quote)}
                          className="mt-4 w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-wait disabled:opacity-60"
                        >
                          {isSelectingPrimary === String(quote.quoteId)
                            ? "Accepting..."
                            : "Accept Supplier Quotation"}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-[2rem] border border-emerald-500/20 bg-emerald-500/[0.04] p-6 shadow-xl shadow-black/20">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold text-white">
            Accepted Supplier Quotations
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Accepted supplier plans are shown project by project. Click a
            project card to view the primary supplier, material allocations,
            shortages, backup supplier options, and all quotation reports.
          </p>
        </div>

        {acceptedProjectGroups.length === 0 ? (
          <EmptyState title="No primary supplier quotations have been accepted yet." />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {acceptedProjectGroups.map((group) => {
              const materialRows = getProjectMaterialRows(group);
              const materialSubtotal = getMaterialSubtotal(group);
              const incompleteCount = materialRows.filter(
                (row) => !row.isComplete,
              ).length;
              const request = getRequestRecord(group.projectRequestId);

              return (
                <button
                  key={group.projectRequestId}
                  type="button"
                  onClick={() =>
                    setSelectedAcceptedProjectId(String(group.projectRequestId))
                  }
                  className="rounded-3xl border border-emerald-500/20 bg-[#08131A] p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/60 hover:shadow-xl hover:shadow-emerald-500/5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-400">
                        Project #{group.projectRequestId}
                      </p>
                      <h3 className="mt-1 text-2xl font-black text-white">
                        {group.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Client: {request?.clientName || "Client"}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] ${
                        incompleteCount === 0
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {incompleteCount === 0
                        ? "All Covered"
                        : `${incompleteCount} Backup Needed`}
                    </span>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                      <p className="text-xs text-slate-500">Primary Supplier</p>
                      <p className="mt-1 font-extrabold text-white">
                        {group.primaryQuote.supplierName}
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                      <p className="text-xs text-slate-500">Supplier Reports</p>
                      <p className="mt-1 font-extrabold text-white">
                        {group.quotes.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                      <p className="text-xs text-emerald-300">
                        Material Subtotal
                      </p>
                      <p className="mt-1 font-extrabold text-white">
                        {formatFullCurrency(materialSubtotal)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 text-sm font-extrabold text-emerald-400">
                    View Accepted Quotation Details →
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {selectedAcceptedGroup &&
        (() => {
          const materialRows = getProjectMaterialRows(selectedAcceptedGroup);
          const materialSubtotal = getMaterialSubtotal(selectedAcceptedGroup);
          const incompleteCount = materialRows.filter(
            (row) => !row.isComplete,
          ).length;
          const request = getRequestRecord(
            selectedAcceptedGroup.projectRequestId,
          );

          return (
            <div
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setSelectedAcceptedProjectId("");
                }
              }}
            >
              <div className="max-h-[92vh] w-full max-w-6xl overflow-y-auto rounded-[2rem] border border-emerald-500/25 bg-[#070B14] p-5 shadow-2xl shadow-black/60 md:p-7">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 md:flex-row md:items-start">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-emerald-400">
                      Project #{selectedAcceptedGroup.projectRequestId} ·
                      Accepted Supplier Plan
                    </p>
                    <h3 className="mt-1 text-3xl font-black text-white">
                      {selectedAcceptedGroup.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-400">
                      Client: {request?.clientName || "Client"} · Primary
                      Supplier:{" "}
                      <span className="font-extrabold text-white">
                        {selectedAcceptedGroup.primaryQuote.supplierName}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] ${
                        incompleteCount === 0
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                      }`}
                    >
                      {incompleteCount === 0
                        ? "All Materials Covered"
                        : `${incompleteCount} Backup Needed`}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedAcceptedProjectId("")}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 text-slate-300 transition hover:border-red-500 hover:text-red-300"
                      aria-label="Close accepted supplier quotation details"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid gap-3 md:grid-cols-4">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="text-xs text-slate-500">Primary Supplier</p>
                    <p className="mt-1 font-extrabold text-white">
                      {selectedAcceptedGroup.primaryQuote.supplierName}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="text-xs text-slate-500">Primary Quotation</p>
                    <p className="mt-1 font-extrabold text-white">
                      {formatFullCurrency(
                        selectedAcceptedGroup.primaryQuote.totalAmount,
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="text-xs text-slate-500">Supplier Reports</p>
                    <p className="mt-1 font-extrabold text-white">
                      {selectedAcceptedGroup.quotes.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                    <p className="text-xs text-emerald-300">
                      Current Material Subtotal
                    </p>
                    <p className="mt-1 font-extrabold text-white">
                      {formatFullCurrency(materialSubtotal)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  {materialRows.map((row) => (
                    <div
                      key={row.stageMaterialId}
                      className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                    >
                      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                        <div>
                          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-amber-400">
                            {row.stageName}
                          </p>
                          <h4 className="mt-1 text-lg font-black text-white">
                            {row.itemName}
                          </h4>
                          <p className="mt-1 text-sm text-slate-400">
                            Required {row.requestedQuantity.toLocaleString()}{" "}
                            {row.unit} · Allocated{" "}
                            {row.allocatedQuantity.toLocaleString()} {row.unit}
                          </p>
                        </div>

                        <span
                          className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] ${
                            row.isComplete
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {row.isComplete
                            ? "Covered"
                            : `Short ${row.remainingQuantity.toLocaleString()} ${
                                row.unit
                              }`}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-2 md:grid-cols-2">
                        {row.acceptedAllocations.map((allocation) => {
                          const quantity =
                            Number(allocation.selectedNowQuantity || 0) +
                            Number(allocation.selectedLaterQuantity || 0);
                          const isPrimary =
                            Number(allocation.quote.quoteId) ===
                            Number(selectedAcceptedGroup.primaryQuote.quoteId);

                          return (
                            <div
                              key={allocation.id}
                              className={`rounded-xl border p-3 ${
                                isPrimary
                                  ? "border-emerald-500/20 bg-emerald-500/5"
                                  : "border-blue-500/20 bg-blue-500/5"
                              }`}
                            >
                              <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-400">
                                {isPrimary
                                  ? "Primary Allocation"
                                  : "Backup Allocation"}
                              </p>
                              <p className="mt-1 font-bold text-white">
                                {allocation.supplierName}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {quantity.toLocaleString()} {row.unit} ×{" "}
                                {formatFullCurrency(allocation.unitPrice)} ={" "}
                                {formatFullCurrency(
                                  quantity * Number(allocation.unitPrice || 0),
                                )}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {!row.isComplete && (
                        <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                          <p className="text-sm font-extrabold text-amber-300">
                            Select Backup Supplier for Missing Quantity
                          </p>

                          {row.backupCandidates.length === 0 ? (
                            <p className="mt-2 text-sm text-red-300">
                              No other supplier quotation currently has
                              remaining availability for this material.
                            </p>
                          ) : (
                            <div className="mt-3 grid gap-2 lg:grid-cols-2">
                              {row.backupCandidates.map((candidate) => {
                                const alreadySelected =
                                  Number(candidate.selectedNowQuantity || 0) +
                                  Number(candidate.selectedLaterQuantity || 0);
                                const availableRemaining = Math.max(
                                  0,
                                  Number(candidate.availableNowQuantity || 0) +
                                    Number(
                                      candidate.deliverLaterQuantity || 0,
                                    ) -
                                    alreadySelected,
                                );
                                const allocateQuantity = Math.min(
                                  row.remainingQuantity,
                                  availableRemaining,
                                );
                                const loadingKey = `${row.stageMaterialId}:${candidate.id}`;

                                return (
                                  <button
                                    key={candidate.id}
                                    type="button"
                                    disabled={isAllocatingBackup === loadingKey}
                                    onClick={() =>
                                      allocateBackupSupplier(row, candidate)
                                    }
                                    className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-left transition hover:border-amber-500 disabled:cursor-wait disabled:opacity-60"
                                  >
                                    <span className="block font-extrabold text-white">
                                      {candidate.supplierName}
                                    </span>
                                    <span className="mt-1 block text-xs text-slate-400">
                                      Allocate{" "}
                                      {allocateQuantity.toLocaleString()}{" "}
                                      {row.unit} ·{" "}
                                      {formatFullCurrency(candidate.unitPrice)}{" "}
                                      / {row.unit || "unit"}
                                    </span>
                                    <span className="mt-2 block text-xs font-extrabold text-amber-400">
                                      {isAllocatingBackup === loadingKey
                                        ? "Allocating..."
                                        : "Use Backup Supplier"}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                  <h4 className="text-lg font-extrabold text-white">
                    All Supplier Quotation Reports
                  </h4>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    {selectedAcceptedGroup.quotes.map((quote) => (
                      <div
                        key={quote.quoteId}
                        className="rounded-xl border border-slate-800 bg-[#050A18] p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-extrabold text-white">
                              {quote.supplierName}
                            </p>
                            <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                              {Number(quote.quoteId) ===
                              Number(selectedAcceptedGroup.primaryQuote.quoteId)
                                ? "Primary Supplier"
                                : "Backup Candidate"}
                            </p>
                          </div>
                          <p className="text-sm font-extrabold text-emerald-400">
                            {formatFullCurrency(quote.totalAmount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      <div className="rounded-[2rem] border border-amber-500/20 bg-amber-500/[0.06] p-6 shadow-xl shadow-black/20">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold text-white">
            Final Project Report Builder
          </h2>
          <p className="mt-1 text-sm text-amber-100/80">
            Projects with an accepted supplier plan but no final report yet are
            shown as cards. Open a card to build the report.
          </p>
        </div>

        {builderProjectGroups.length === 0 ? (
          <EmptyState title="No accepted projects are waiting for a final report." />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {builderProjectGroups.map((group) => {
              const request = getRequestRecord(group.projectRequestId);
              const supervisor = getAssignedSupervisor(group.projectRequestId);
              const rows = getProjectMaterialRows(group);
              const ready =
                rows.length > 0 && rows.every((row) => row.isComplete);
              const subtotal = getMaterialSubtotal(group);

              return (
                <button
                  key={group.projectRequestId}
                  type="button"
                  onClick={() => openBuilderProject(group)}
                  className={`rounded-2xl border p-5 text-left transition ${selectedBuilderProjectId === String(group.projectRequestId) ? "border-amber-500 bg-amber-500/10" : "border-slate-800 bg-slate-950/70 hover:border-amber-500/40"}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                        Project #{group.projectRequestId}
                      </p>
                      <h3 className="mt-1 text-xl font-black text-white">
                        {group.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-400">
                        Client: {request?.clientName || "Client"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] ${ready ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-amber-500/30 bg-amber-500/10 text-amber-300"}`}
                    >
                      {ready ? "Ready" : "Backup Required"}
                    </span>
                  </div>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <p className="text-sm text-slate-400">
                      Primary:{" "}
                      <span className="font-bold text-white">
                        {group.primaryQuote.supplierName}
                      </span>
                    </p>
                    <p className="text-sm text-slate-400">
                      Supervisor:{" "}
                      <span className="font-bold text-white">
                        {supervisor.name}
                      </span>
                    </p>
                    <p className="text-sm text-slate-400">
                      Materials:{" "}
                      <span className="font-bold text-white">
                        {rows.length}
                      </span>
                    </p>
                    <p className="text-sm text-slate-400">
                      Material Subtotal:{" "}
                      <span className="font-bold text-emerald-400">
                        {formatFullCurrency(subtotal)}
                      </span>
                    </p>
                  </div>
                  <p className="mt-4 text-sm font-extrabold text-amber-400">
                    Open Final Report Builder →
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {selectedBuilderGroup && (
          <div className="mt-6 rounded-3xl border border-amber-500/25 bg-[#0A0D14] p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                  Building Final Report
                </p>
                <h3 className="mt-1 text-2xl font-black text-white">
                  {selectedBuilderGroup.title}
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Project #{selectedBuilderGroup.projectRequestId} · Primary
                  supplier: {selectedBuilderGroup.primaryQuote.supplierName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBuilderProjectId("")}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                Close Builder
              </button>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3">
                <p className="text-xs text-slate-500">Project</p>
                <p className="mt-1 font-extrabold text-white">
                  {selectedBuilderGroup.title} · #
                  {selectedBuilderGroup.projectRequestId}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-3">
                <p className="text-xs text-slate-500">Assigned Supervisor</p>
                <p className="mt-1 font-extrabold text-white">
                  {selectedBuilderSupervisor?.name || "Not assigned"}
                </p>
                {selectedBuilderSupervisor?.email && (
                  <p className="mt-1 text-xs text-slate-500">
                    {selectedBuilderSupervisor.email}
                  </p>
                )}
              </div>

              <input
                type="text"
                value="Material Quotation Report"
                readOnly
                className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 font-bold text-slate-300 outline-none"
              />

              <input
                type="number"
                min="1"
                step="1"
                value={clientReportForm.estimatedWorkingDays}
                onChange={(event) =>
                  updateClientReportForm(
                    "estimatedWorkingDays",
                    event.target.value,
                  )
                }
                placeholder="Estimated working days"
                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              />

              <textarea
                value={clientReportForm.companyNote}
                onChange={(event) =>
                  updateClientReportForm("companyNote", event.target.value)
                }
                rows="3"
                placeholder="Company note to client and supplier(s)"
                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500 lg:col-span-2"
              />
            </div>

          <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/70 p-5">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h4 className="text-xl font-extrabold text-white">
                    Company Additional Charges
                  </h4>
                  <p className="mt-1 text-sm text-slate-400">
                    Charge Total = Quantity × Days Used × Unit Price.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCompanyCharge}
                  className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-extrabold text-amber-400 transition hover:bg-amber-500 hover:text-black"
                >
                  <Plus size={16} /> Add Charge
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {(clientReportForm?.charges || []).map((charge, index) => (
                  <div
                    key={charge.id || index}
                    className="rounded-2xl border border-slate-800 bg-[#070A0F] p-4"
                  >
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <p className="text-sm font-extrabold text-white">
                        Charge {index + 1}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeCompanyCharge(charge.id)}
                        className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-400 transition hover:bg-red-500 hover:text-white"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-slate-400">Category</label>
                        <select
                          value={charge.chargeType || "labour"}
                          onChange={(event) => {
                            const val = event.target.value;
                            updateCompanyCharge(charge.id, "chargeType", val);
                            updateCompanyCharge(charge.id, "chargeName", val);
                          }}
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
                        >
                          <option value="labour">Labour</option>
                          <option value="jcb">JCB</option>
                          <option value="equipment">Equipment</option>
                          <option value="transport">Transport</option>
                          <option value="site_preparation">Site Preparation</option>
                          <option value="service">Service</option>
                          <option value="other">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs text-slate-400">Quantity (Persons / Units)</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={charge.quantity || "1"}
                          onChange={(event) =>
                            updateCompanyCharge(
                              charge.id,
                              "quantity",
                              event.target.value,
                            )
                          }
                          placeholder="Count"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs text-slate-400">Number of Days Used</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={charge.unitDays || "1"}
                          onChange={(event) =>
                            updateCompanyCharge(
                              charge.id,
                              "unitDays",
                              event.target.value,
                            )
                          }
                          placeholder="Days"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs text-slate-400">Unit Price (Per Day / Person)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={charge.unitPrice || ""}
                          onChange={(event) =>
                            updateCompanyCharge(
                              charge.id,
                              "unitPrice",
                              event.target.value,
                            )
                          }
                          placeholder="Unit Price"
                          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="md:col-span-2 xl:col-span-3">
                        <label className="mb-1 block text-xs text-slate-400">Charge Description</label>
                        <textarea
                          value={charge.description || ""}
                          onChange={(event) =>
                            updateCompanyCharge(
                              charge.id,
                              "description",
                              event.target.value,
                            )
                          }
                          rows="2"
                          placeholder="Explain reason for this charge"
                          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
                        />
                      </div>

                      <div className="flex flex-col justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3">
                        <p className="text-xs text-emerald-300">
                          Charge Total
                        </p>
                        <p className="mt-1 text-xl font-black text-white">
                          {formatFullCurrency(
                            Number(charge.quantity || 1) *
                            Number(charge.unitDays || 1) *
                            Number(charge.unitPrice || 0)
                          )}
                        </p>
                        <p className="mt-1 text-[11px] text-emerald-200/70">
                          {Number(charge.quantity || 1)} units × {Number(charge.unitDays || 1)} days × {formatFullCurrency(Number(charge.unitPrice || 0))}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div> 

            {!selectedBuilderReady && (
              <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-200">
                {selectedBuilderRows.some((row) => !row.isComplete)
                  ? "Complete all missing material quantities using backup suppliers before sending the final report."
                  : "The project must have an assigned active supervisor before the final report can be sent."}
              </div>
            )}

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                  Material Subtotal
                </p>
                <p className="mt-2 text-xl font-extrabold text-white">
                  {formatFullCurrency(selectedBuilderMaterialSubtotal)}
                </p>
              </div>
              <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
                  Company Charges
                </p>
                <p className="mt-2 text-xl font-extrabold text-white">
                  {formatFullCurrency(additionalChargesTotal)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                  Final Project Total
                </p>
                <p className="mt-2 text-xl font-extrabold text-white">
                  {formatFullCurrency(finalProjectTotal)}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedBuilderReady}
              onClick={submitFinalReport}
              className="mt-5 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send Final Report to Client and Supplier(s)
            </button>
          </div>
        )}
      </div>

      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-5">
          <h2 className="text-2xl font-extrabold text-white">
            Completed Final Reports
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Final reports already generated and sent are stored project-wise
            here.
          </p>
        </div>

        {latestCompletedReports.length === 0 ? (
          <EmptyState title="No completed final reports yet." />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {latestCompletedReports.map((report) => (
              <article
                key={report.id}
                className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                      Project #{report.projectRequestId}
                    </p>
                    <h3 className="mt-1 text-xl font-black text-white">
                      {report.projectTitle || report.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Client: {report.clientName} · Supervisor:{" "}
                      {report.supervisorName || "Not assigned"}
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] text-emerald-300">
                    {report.status || "sent"}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-xs text-slate-500">Material Subtotal</p>
                    <p className="mt-1 font-extrabold text-white">
                      {formatFullCurrency(report.materialSubtotal)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-xs text-slate-500">Company Charges</p>
                    <p className="mt-1 font-extrabold text-white">
                      {formatFullCurrency(report.additionalChargesTotal)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
                    <p className="text-xs text-emerald-300">Final Total</p>
                    <p className="mt-1 font-extrabold text-white">
                      {formatFullCurrency(report.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => downloadFinalReport(report)}
                    className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
                  >
                    <Download size={17} /> Download Final Report
                  </button>
{normalizeStatus(report.status) === "accepted" &&
  isProjectApprovedForReport(report) &&
  !report.hasSentToSuppliers &&
  !(report.finalOrders && report.finalOrders.length > 0) && (
    <button
      type="button"
      onClick={() => sendAcceptedReportToSuppliers(report)}
      className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-extrabold text-emerald-400 hover:bg-emerald-500 hover:text-black transition"
    >
      Create Supplier Orders
    </button>
)}

{normalizeStatus(report.status) === "accepted" &&
  (report.hasSentToSuppliers || (report.finalOrders && report.finalOrders.length > 0)) && (
    <span className="flex items-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-bold text-emerald-400">
      Orders Sent to Supplier(s)
    </span>
)}

{normalizeStatus(report.status) === "accepted" &&
  !isProjectApprovedForReport(report) && (
    <span className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-400">
      Approve Project after client payment to create supplier orders
    </span>
)}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function SupplierQuoteCard({ quote, onDecideItem }) {
  return (
    <article className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
      <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
            {quote.supplierName}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold text-white">
            {quote.title}
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Total:{" "}
            <span className="font-extrabold text-emerald-400">
              {formatFullCurrency(quote.totalAmount)}
            </span>
          </p>
        </div>

        <span className="rounded-full bg-blue-500/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
          {quote.quoteStatus}
        </span>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h4 className="font-extrabold text-white">Quoted Materials</h4>
          <span className="rounded-lg bg-amber-500/10 px-3 py-1 text-sm font-extrabold text-amber-400">
            {(quote.quoteItems || []).length}
          </span>
        </div>

        {(quote.quoteItems || []).length === 0 ? (
          <p className="text-sm text-slate-500">No quoted materials found.</p>
        ) : (
          <div className="space-y-3">
            {(quote.quoteItems || []).map((item) => (
              <QuoteItemRow
                key={item.id || item.quoteItemId}
                item={item}
                onDecideItem={onDecideItem}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function QuoteItemRow({ item, onDecideItem }) {
  const quoteItemId = item.id || item.quoteItemId;
  const requestedQuantity = Number(
    item.requestedQuantity ?? item.requested_quantity ?? item.quantity ?? 0,
  );
  const unitPrice = Number(item.unitPrice ?? item.unit_price ?? 0);
  const lineTotal = Number(
    item.lineTotal ?? item.line_total ?? requestedQuantity * unitPrice,
  );
  const decision = String(item.decision || "pending")
    .trim()
    .toLowerCase();
  const isAccepted = decision === "accepted";
  const isRejected = decision === "rejected";
  const isBlocked = Boolean(item.blockedByAcceptedSupplier);

  const decisionLabel = isAccepted
    ? "Accepted"
    : isRejected
      ? "Rejected"
      : isBlocked
        ? "Already Selected"
        : "Pending";

  let decisionClass = "border-amber-500/30 bg-amber-500/10 text-amber-400";
  if (isAccepted) {
    decisionClass = "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
  } else if (isRejected) {
    decisionClass = "border-red-500/30 bg-red-500/10 text-red-400";
  } else if (isBlocked) {
    decisionClass = "border-blue-500/30 bg-blue-500/10 text-blue-300";
  }

  const handleDecision = (nextDecision) => {
    if (typeof onDecideItem === "function") {
      onDecideItem(item, nextDecision, {
        selectedQuantity: requestedQuantity,
      });
    }
  };

  const goToAcceptedItem = () => {
    if (!item.acceptedQuoteItemId) return;
    const acceptedElement = document.getElementById(
      `quote-item-${item.acceptedQuoteItemId}`,
    );
    if (!acceptedElement) return;
    requestAnimationFrame(() => {
      acceptedElement.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "nearest",
      });
      acceptedElement.focus({ preventScroll: true });
    });
  };

  return (
    <article
      id={`quote-item-${quoteItemId}`}
      tabIndex={-1}
      className="overflow-hidden rounded-2xl border border-slate-800 bg-[#050A18] outline-none"
    >
      <div className="border-b border-slate-800 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
              {item.stageName || item.stage_name || "Construction Stage"}
            </p>
            <h4 className="mt-2 break-words text-xl font-extrabold text-white">
              {item.itemName || item.item_name_snapshot || "Material Item"}
            </h4>
            <p className="mt-2 text-sm text-slate-400">
              Requested:{" "}
              <span className="font-bold text-slate-200">
                {requestedQuantity.toLocaleString()} {item.unit || ""}
              </span>
            </p>
          </div>

          <span
            className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${decisionClass}`}
          >
            {decisionLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-slate-800">
        <div className="bg-[#070D1C] p-4">
          <p className="text-xs text-slate-500">Unit Price</p>
          <p className="mt-2 break-words font-extrabold text-white">
            LKR {unitPrice.toLocaleString()}
          </p>
        </div>
        <div className="bg-[#070D1C] p-4">
          <p className="text-xs text-slate-500">Line Total</p>
          <p className="mt-2 break-words font-extrabold text-emerald-400">
            LKR {lineTotal.toLocaleString()}
          </p>
        </div>
      </div>

      {item.supplierNote && (
        <div className="border-t border-slate-800 px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Supplier Note
          </p>
          <p className="mt-2 break-words text-sm leading-6 text-slate-400">
            {item.supplierNote}
          </p>
        </div>
      )}

      {item.isLowestPrice && (
        <div className="mx-5 mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            Best Price
          </p>
          <p className="mt-1 text-sm font-bold text-white">
            This supplier currently offers the lowest unit price.
          </p>
        </div>
      )}

      {isBlocked ? (
        <div className="p-5">
          <button
            type="button"
            onClick={goToAcceptedItem}
            className="w-full rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-left transition hover:border-amber-400 hover:bg-amber-500/15"
          >
            <span className="block text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
              Already selected from another supplier
            </span>
            <span className="mt-2 block text-sm font-bold leading-6 text-white">
              Selected from{" "}
              <span className="text-emerald-400">
                {item.acceptedSupplierName || "another supplier"}
              </span>
              .
            </span>
          </button>
        </div>
      ) : isAccepted ? (
        <div className="p-5">
          <div className="mb-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-400">
              Selected Supplier
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-300">
              The full requested quantity is selected from this supplier.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDecision("rejected")}
            className="min-h-12 w-full rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-extrabold text-red-400 transition hover:bg-red-500 hover:text-white"
          >
            Reject Accepted Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleDecision("accepted")}
            className="min-h-12 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-extrabold text-emerald-400 transition hover:bg-emerald-500 hover:text-slate-950"
          >
            Accept Item
          </button>
          <button
            type="button"
            onClick={() => handleDecision("rejected")}
            className={`min-h-12 rounded-xl px-4 py-3 text-sm font-extrabold transition ${
              isRejected
                ? "bg-red-500 text-white"
                : "border border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white"
            }`}
          >
            {isRejected ? "Item Rejected" : "Reject Item"}
          </button>
        </div>
      )}
    </article>
  );
}

function ProcurementApprovalForm({ report, paymentPlan, submit, isSaving }) {
  const supplierGroups = useMemo(() => {
    const groups = new Map();

    (report.items || []).forEach((item) => {
      const supplierId = Number(item.supplierId);
      const key = String(supplierId);

      if (!groups.has(key)) {
        groups.set(key, {
          supplierId,
          supplierName: item.supplierName || `Supplier ${supplierId}`,
          items: [],
        });
      }

      groups.get(key).items.push(item);
    });

    return [...groups.values()];
  }, [report]);

  const clientFundsReceived = Number(paymentPlan?.paidAmount || 0);
  const roundFundingAmount = (value) =>
    Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

  const minimumCompanyDeliveryDate = useMemo(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  const [approved, setApproved] = useState(false);
  const [companyNote, setCompanyNote] = useState(
    "Client accepted the material report. Please confirm the delivery schedule and order details.",
  );
  const [formError, setFormError] = useState("");
  const [supplierConfigs, setSupplierConfigs] = useState(() => {
    let remainingClientFunds = clientFundsReceived;

    return supplierGroups.map((group) => {
      const materialTotal = roundFundingAmount(
        group.items.reduce(
          (total, item) => total + Number(item.lineTotal || 0),
          0,
        ),
      );
      const clientFundedAmount = roundFundingAmount(
        Math.min(remainingClientFunds, materialTotal),
      );
      const companyAdvanceAmount = roundFundingAmount(
        Math.max(0, materialTotal - clientFundedAmount),
      );
      remainingClientFunds = roundFundingAmount(
        Math.max(0, remainingClientFunds - clientFundedAmount),
      );

      return {
        supplierId: group.supplierId,
        supplierName: group.supplierName,
        items: group.items,
        transportResponsibility: "supplier",
        supplierPaymentTerms: "half_advance",
        fundingSource:
          companyAdvanceAmount <= 0
            ? "client_funds"
            : clientFundedAmount <= 0
              ? "company_advance"
              : "mixed",
        clientFundedAmount,
        companyAdvanceAmount,
        supplierPaidAmount: 0,
        transportCharge: 0,
        deliveryAddress: "",
        siteContactName: "",
        siteContactPhone: "",
        preferredDeliveryDate: "",
        transportContactName: "",
        transportContactPhone: "",
        transportNote: "",
        companyNote: "",
      };
    });
  });

  const getMaterialTotalForConfig = (config) =>
    roundFundingAmount(
      (config.items || []).reduce(
        (total, item) => total + Number(item.lineTotal || 0),
        0,
      ),
    );

  const getOrderTotalForConfig = (config) =>
    roundFundingAmount(
      getMaterialTotalForConfig(config) + Number(config.transportCharge || 0),
    );

  const updateSupplierConfig = (supplierId, field, value) => {
    setSupplierConfigs((current) =>
      current.map((config) => {
        if (Number(config.supplierId) !== Number(supplierId)) return config;

        const next = { ...config, [field]: value };
        const orderTotal = getOrderTotalForConfig(next);

        if (field === "fundingSource") {
          if (value === "client_funds") {
            next.clientFundedAmount = orderTotal;
            next.companyAdvanceAmount = 0;
          } else if (value === "company_advance") {
            next.clientFundedAmount = 0;
            next.companyAdvanceAmount = orderTotal;
          } else {
            const clientAmount = Math.min(
              orderTotal,
              Math.max(0, Number(config.clientFundedAmount || 0)),
            );
            next.clientFundedAmount = roundFundingAmount(clientAmount);
            next.companyAdvanceAmount = roundFundingAmount(
              orderTotal - clientAmount,
            );
          }
        }

        return next;
      }),
    );
  };

  const updateTransportCharge = (supplierId, value) => {
    setSupplierConfigs((current) =>
      current.map((config) => {
        if (Number(config.supplierId) !== Number(supplierId)) return config;

        const transportCharge = roundFundingAmount(
          Math.max(0, Number(value || 0)),
        );
        const next = { ...config, transportCharge };
        const orderTotal = getOrderTotalForConfig(next);

        if (next.fundingSource === "client_funds") {
          next.clientFundedAmount = orderTotal;
          next.companyAdvanceAmount = 0;
        } else if (next.fundingSource === "company_advance") {
          next.clientFundedAmount = 0;
          next.companyAdvanceAmount = orderTotal;
        } else {
          const clientAmount = Math.min(
            orderTotal,
            Math.max(0, Number(next.clientFundedAmount || 0)),
          );
          next.clientFundedAmount = roundFundingAmount(clientAmount);
          next.companyAdvanceAmount = roundFundingAmount(
            orderTotal - clientAmount,
          );
        }

        return next;
      }),
    );
  };

  const updateMixedFundingAmount = (supplierId, field, value) => {
    setSupplierConfigs((current) =>
      current.map((config) => {
        if (Number(config.supplierId) !== Number(supplierId)) return config;

        const orderTotal = getOrderTotalForConfig(config);
        const enteredAmount = roundFundingAmount(
          Math.min(orderTotal, Math.max(0, Number(value || 0))),
        );

        if (field === "clientFundedAmount") {
          return {
            ...config,
            clientFundedAmount: enteredAmount,
            companyAdvanceAmount: roundFundingAmount(
              orderTotal - enteredAmount,
            ),
          };
        }

        return {
          ...config,
          companyAdvanceAmount: enteredAmount,
          clientFundedAmount: roundFundingAmount(orderTotal - enteredAmount),
        };
      }),
    );
  };

  const totalProcurementValue = roundFundingAmount(
    supplierConfigs.reduce(
      (total, config) => total + getOrderTotalForConfig(config),
      0,
    ),
  );
  const totalClientFunding = roundFundingAmount(
    supplierConfigs.reduce(
      (total, config) => total + Number(config.clientFundedAmount || 0),
      0,
    ),
  );
  const totalCompanyAdvance = roundFundingAmount(
    supplierConfigs.reduce(
      (total, config) => total + Number(config.companyAdvanceAmount || 0),
      0,
    ),
  );
  const clientFundingShortfall = roundFundingAmount(
    Math.max(0, totalClientFunding - clientFundsReceived),
  );
  const clientFundsRemaining = roundFundingAmount(
    Math.max(0, clientFundsReceived - totalClientFunding),
  );
  const hasClientFundingShortfall = clientFundingShortfall > 0.01;

  const handleSubmit = (event) => {
    event.preventDefault();
    setFormError("");

    if (!approved) {
      setFormError("Confirm the supplier order details before creating orders.");
      return;
    }

    for (const config of supplierConfigs) {
      const orderTotal = getOrderTotalForConfig(config);

      if (!config.deliveryAddress.trim()) {
        setFormError(`Delivery address is required for ${config.supplierName}.`);
        return;
      }

      if (!config.preferredDeliveryDate) {
        setFormError(
          `Preferred delivery date is required for ${config.supplierName}.`,
        );
        return;
      }

      if (config.preferredDeliveryDate < minimumCompanyDeliveryDate) {
        setFormError(
          `${config.supplierName}'s requested delivery date cannot be before today.`,
        );
        return;
      }

      if (
        Math.abs(
          Number(config.clientFundedAmount || 0) +
            Number(config.companyAdvanceAmount || 0) -
            orderTotal,
        ) > 0.01
      ) {
        setFormError(
          `Client funding and company advance must equal ${formatFullCurrency(orderTotal)} for ${config.supplierName}.`,
        );
        return;
      }
    }

    if (hasClientFundingShortfall) {
      setFormError(
        `Client funds are insufficient by ${formatFullCurrency(clientFundingShortfall)}. Use mixed funding or company advance.`,
      );
      return;
    }

    submit({
      procurementApproved: true,
      companyNote,
      supplierConfigs: supplierConfigs.map((config) => ({
        supplierId: config.supplierId,
        transportResponsibility: config.transportResponsibility,
        supplierPaymentTerms: "half_advance",
        fundingSource: config.fundingSource,
        clientFundedAmount: Number(config.clientFundedAmount || 0),
        companyAdvanceAmount: Number(config.companyAdvanceAmount || 0),
        supplierPaidAmount: 0,
        transportCharge: Number(config.transportCharge || 0),
        deliveryAddress: config.deliveryAddress,
        siteContactName: config.siteContactName,
        siteContactPhone: config.siteContactPhone,
        preferredDeliveryDate: config.preferredDeliveryDate || null,
        transportContactName: config.transportContactName,
        transportContactPhone: config.transportContactPhone,
        transportNote: config.transportNote,
        companyNote: config.companyNote,
      })),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5">
        <h3 className="text-lg font-extrabold text-white">
          Procurement Funding
        </h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <FinanceDetail
            label="Client funds received"
            value={formatFullCurrency(clientFundsReceived)}
          />
          <FinanceDetail
            label="Client funds allocated"
            value={formatFullCurrency(totalClientFunding)}
          />
          <FinanceDetail
            label={
              hasClientFundingShortfall
                ? "Client-fund shortfall"
                : "Client funds remaining"
            }
            value={formatFullCurrency(
              hasClientFundingShortfall
                ? clientFundingShortfall
                : clientFundsRemaining,
            )}
          />
          <FinanceDetail
            label="Company advance"
            value={formatFullCurrency(totalCompanyAdvance)}
          />
        </div>
      </section>

      {supplierConfigs.map((config) => {
        const materialTotal = getMaterialTotalForConfig(config);
        const orderTotal = getOrderTotalForConfig(config);
        const supplierPending = orderTotal;

        return (
          <section
            key={config.supplierId}
            className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1120]"
          >
            <div className="flex flex-col justify-between gap-3 border-b border-slate-800 p-5 md:flex-row md:items-start">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                  Supplier Procurement Configuration
                </p>
                <h3 className="mt-2 text-xl font-extrabold text-white">
                  {config.supplierName}
                </h3>
              </div>
              <p className="text-xl font-extrabold text-emerald-400">
                {formatFullCurrency(orderTotal)}
              </p>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-2">
              <SelectField
                label="Transport responsibility"
                value={config.transportResponsibility}
                onChange={(value) =>
                  updateSupplierConfig(
                    config.supplierId,
                    "transportResponsibility",
                    value,
                  )
                }
                options={[
                  ["supplier", "Supplier"],
                  ["company", "Construction Company"],
                ]}
              />

              <SelectField
                label="Funding source"
                value={config.fundingSource}
                onChange={(value) =>
                  updateSupplierConfig(config.supplierId, "fundingSource", value)
                }
                options={[
                  ["client_funds", "Client funds"],
                  ["company_advance", "Company advance"],
                  ["mixed", "Mixed funding"],
                ]}
              />

              <TextField
                label="Delivery address"
                value={config.deliveryAddress}
                onChange={(value) =>
                  updateSupplierConfig(config.supplierId, "deliveryAddress", value)
                }
              />

              <TextField
                label="Preferred delivery date"
                type="date"
                min={minimumCompanyDeliveryDate}
                value={config.preferredDeliveryDate}
                onChange={(value) =>
                  updateSupplierConfig(
                    config.supplierId,
                    "preferredDeliveryDate",
                    value,
                  )
                }
              />

              <TextField
                label="Site contact name"
                value={config.siteContactName}
                onChange={(value) =>
                  updateSupplierConfig(config.supplierId, "siteContactName", value)
                }
              />

              <TextField
                label="Site contact phone"
                value={config.siteContactPhone}
                onChange={(value) =>
                  updateSupplierConfig(config.supplierId, "siteContactPhone", value)
                }
              />

              {config.transportResponsibility === "supplier" && (
                <NumberField
                  label="Transport charge"
                  value={config.transportCharge}
                  onChange={(value) =>
                    updateTransportCharge(config.supplierId, value)
                  }
                />
              )}

              <TextField
                label="Transport contact name"
                value={config.transportContactName}
                onChange={(value) =>
                  updateSupplierConfig(
                    config.supplierId,
                    "transportContactName",
                    value,
                  )
                }
              />

              <TextField
                label="Transport contact phone"
                value={config.transportContactPhone}
                onChange={(value) =>
                  updateSupplierConfig(
                    config.supplierId,
                    "transportContactPhone",
                    value,
                  )
                }
              />
            </div>

            {config.fundingSource === "mixed" && (
              <div className="grid gap-4 border-t border-slate-800 p-5 md:grid-cols-2">
                <NumberField
                  label="Client funded amount"
                  value={config.clientFundedAmount}
                  onChange={(value) =>
                    updateMixedFundingAmount(
                      config.supplierId,
                      "clientFundedAmount",
                      value,
                    )
                  }
                />
                <NumberField
                  label="Company advance amount"
                  value={config.companyAdvanceAmount}
                  onChange={(value) =>
                    updateMixedFundingAmount(
                      config.supplierId,
                      "companyAdvanceAmount",
                      value,
                    )
                  }
                />
              </div>
            )}

            <div className="border-t border-slate-800 p-5">
              <TextAreaField
                label="Transport note"
                value={config.transportNote}
                onChange={(value) =>
                  updateSupplierConfig(config.supplierId, "transportNote", value)
                }
              />
            </div>

            <div className="border-t border-slate-800 p-5">
              <h4 className="font-extrabold text-white">Final Order Materials</h4>
              <div className="mt-3 space-y-2">
                {(config.items || []).map((item) => {
                  const quantity =
                    Number(item.selectedQuantity || 0) ||
                    Number(item.selectedNowQuantity || 0) +
                      Number(item.selectedLaterQuantity || 0);

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-bold text-white">{item.itemName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {quantity} {item.unit} × {formatFullCurrency(item.unitPrice)}
                        </p>
                      </div>
                      <p className="font-extrabold text-emerald-400">
                        {formatFullCurrency(item.lineTotal)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 border-t border-slate-800 p-5 sm:grid-cols-2 xl:grid-cols-4">
              <FinanceDetail
                label="Material total"
                value={formatFullCurrency(materialTotal)}
              />
              <FinanceDetail
                label="Order total"
                value={formatFullCurrency(orderTotal)}
              />
              <FinanceDetail
                label="Funding allocated"
                value={formatFullCurrency(
                  Number(config.clientFundedAmount || 0) +
                    Number(config.companyAdvanceAmount || 0),
                )}
              />
              <FinanceDetail
                label="Supplier pending"
                value={formatFullCurrency(supplierPending)}
              />
            </div>
          </section>
        );
      })}

      <section className="rounded-3xl border border-amber-500/25 bg-amber-500/10 p-5">
        <h3 className="text-lg font-extrabold text-white">
          Company Approval Summary
        </h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <FinanceDetail
            label="Total procurement value"
            value={formatFullCurrency(totalProcurementValue)}
          />
          <FinanceDetail
            label="Client funds allocated"
            value={formatFullCurrency(totalClientFunding)}
          />
          <FinanceDetail
            label={
              hasClientFundingShortfall
                ? "Client-fund shortfall"
                : "Client funds remaining"
            }
            value={formatFullCurrency(
              hasClientFundingShortfall
                ? clientFundingShortfall
                : clientFundsRemaining,
            )}
          />
          <FinanceDetail
            label="Company advance"
            value={formatFullCurrency(totalCompanyAdvance)}
          />
        </div>

        <div className="mt-4">
          <TextAreaField
            label="Overall company note to suppliers"
            value={companyNote}
            onChange={setCompanyNote}
          />
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-amber-500/30 bg-slate-950/50 p-4">
          <input
            type="checkbox"
            checked={approved}
            onChange={(event) => setApproved(event.target.checked)}
            className="mt-1 h-5 w-5 accent-amber-500"
          />
          <span>
            <span className="block font-extrabold text-white">
              Approve these supplier orders
            </span>
            <span className="mt-1 block text-sm leading-6 text-slate-400">
              I confirm the supplier selections, quantities, funding source,
              transport responsibility, delivery address, and preferred delivery
              date. Supplier delivery unlocks after the separate 50% advance
              payment.
            </span>
          </span>
        </label>
      </section>

      {formError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-300">
          {formError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSaving || hasClientFundingShortfall}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-4 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <ShieldCheck size={19} />
        {isSaving
          ? "Creating Supplier Orders..."
          : hasClientFundingShortfall
            ? "Resolve Client Funding Shortfall"
            : "Create Supplier Orders"}
      </button>
    </form>
  );
}

function SelectField({ label, value, onChange, options }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-300">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
      >
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder = "",
  type = "text",
  min,
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-300">
        {label}
      </span>
      <input
        type={type}
        min={min}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
      />
    </label>
  );
}

function NumberField({ label, value, onChange, disabled = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-300">
        {label}
      </span>
      <input
        type="number"
        min="0"
        step="0.01"
        value={value ?? 0}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value || 0))}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
      />
    </label>
  );
}

function TextAreaField({ label, value, onChange }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-bold text-slate-300">
        {label}
      </span>
      <textarea
        rows="3"
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500"
      />
    </label>
  );
}

function ClientMaterialReportCard({ report, sendAcceptedReportToSuppliers }) {
  return (
    <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl font-extrabold text-white">
              {report.title}
            </h3>

            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-bold text-slate-300">
              Revision {report.revisionNumber || 1}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs text-slate-500">Client</p>
              <p className="mt-1 font-bold text-white">{report.clientName}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs text-slate-500">Supervisor</p>
              <p className="mt-1 font-bold text-white">
                {report.supervisorName || "Not assigned"}
              </p>
              {report.supervisorEmail && (
                <p className="mt-1 break-all text-xs text-slate-500">
                  {report.supervisorEmail}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <p className="text-xs text-slate-500">Material Subtotal</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(report.materialSubtotal)}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3">
              <p className="text-xs text-emerald-300">Final Total</p>
              <p className="mt-1 font-extrabold text-white">
                {formatFullCurrency(report.totalAmount)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-3 text-sm text-slate-400">
            <span>Items: {report.items.length}</span>
            <span>Company charges: {report.charges.length}</span>
            <span>
              Charges total: {formatFullCurrency(report.additionalChargesTotal)}
            </span>
          </div>

          {report.companyNote && (
            <p className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-sm leading-6 text-slate-300">
              Company note: {report.companyNote}
            </p>
          )}

          {report.clientNote && (
            <p className="mt-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm leading-6 text-blue-200">
              Client note: {report.clientNote}
            </p>
          )}

          {report.items.length > 0 && (
            <details
              open
              className="group mt-4 overflow-hidden rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.04]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-extrabold text-white">
                    Accepted Material Items
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {report.items.length} selected material
                    {report.items.length === 1 ? "" : "s"} from the relevant
                    hardware suppliers
                  </p>
                </div>

                <span className="text-slate-400 transition group-open:rotate-180">
                  ▼
                </span>
              </summary>

              <div className="space-y-4 border-t border-slate-800 p-4">
                {report.items.map((item, index) => {
                  const selectedTotalQuantity =
                    Number(item.selectedQuantity || 0) ||
                    Number(item.selectedNowQuantity || 0) +
                      Number(item.selectedLaterQuantity || 0);

                  return (
                    <article
                      key={
                        item.id ||
                        item.quoteItemId ||
                        `${item.stageMaterialId}-${index}`
                      }
                      className="overflow-hidden rounded-2xl border border-slate-800 bg-[#070A0F]"
                    >
                      <div className="border-b border-slate-800 p-4">
                        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                          {item.stageName}
                        </p>
                        <h4 className="mt-2 break-words text-lg font-extrabold text-white">
                          {item.itemName}
                        </h4>
                        <p className="mt-2 text-sm text-slate-400">
                          Supplier:{" "}
                          <span className="font-bold text-slate-200">
                            {item.supplierName}
                          </span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-px bg-slate-800 md:grid-cols-4">
                        <div className="bg-slate-950/90 p-4">
                          <p className="text-xs text-slate-500">Requested Quantity</p>
                          <p className="mt-2 font-extrabold text-white">
                            {Number(item.requestedQuantity || 0).toLocaleString()} {item.unit}
                          </p>
                        </div>

                        <div className="bg-slate-950/90 p-4">
                          <p className="text-xs text-slate-500">Selected Quantity</p>
                          <p className="mt-2 font-extrabold text-emerald-400">
                            {selectedTotalQuantity.toLocaleString()} {item.unit}
                          </p>
                        </div>

                        <div className="bg-slate-950/90 p-4">
                          <p className="text-xs text-slate-500">Unit Price</p>
                          <p className="mt-2 font-extrabold text-white">
                            {formatFullCurrency(item.unitPrice)}
                          </p>
                        </div>

                        <div className="bg-slate-950/90 p-4">
                          <p className="text-xs text-slate-500">Material Total</p>
                          <p className="mt-2 font-extrabold text-emerald-400">
                            {formatFullCurrency(item.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </article>
                  );
                })}

                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-300">
                      Accepted Materials Subtotal
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      Total value of all selected supplier items
                    </p>
                  </div>

                  <p className="text-xl font-extrabold text-emerald-400">
                    {formatFullCurrency(report.materialSubtotal)}
                  </p>
                </div>
              </div>
            </details>
          )}
          {report.charges.length > 0 && (
            <details className="group mt-4 overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/50">
              <summary className="flex cursor-pointer list-none items-center justify-between p-4 font-bold text-white">
                Company Additional Charges
                <span className="text-slate-400 transition group-open:rotate-180">
                  ▼
                </span>
              </summary>

              <div className="space-y-3 border-t border-slate-800 p-4">
                {report.charges.map((charge) => (
                  <div
                    key={charge.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#070A0F] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="font-extrabold text-white">
                        {charge.chargeName || charge.charge_name}
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        {Number(charge.quantity || 0).toLocaleString()}{" "}
                        {charge.unit || ""} ×{" "}
                        {formatFullCurrency(
                          charge.unitPrice || charge.unit_price,
                        )}
                      </p>
                      {(charge.description || charge.charge_description) && (
                        <p className="mt-1 text-xs text-slate-500">
                          {charge.description || charge.charge_description}
                        </p>
                      )}
                    </div>

                    <p className="font-extrabold text-emerald-400">
                      {formatFullCurrency(
                        charge.lineTotal || charge.line_total,
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        <div className="flex flex-col gap-2 lg:items-end">
          <StatusBadge status={report.status} />

          {report.status === "accepted" && !report.hasSentToSuppliers && (
            <button
              type="button"
              onClick={() => sendAcceptedReportToSuppliers(report)}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-black transition hover:bg-amber-400"
            >
              Review & Approve Procurement
            </button>
          )}

          {report.hasSentToSuppliers && (
            <span className="rounded-xl bg-emerald-500/10 px-4 py-2 text-sm font-bold text-emerald-400">
              Sent to Suppliers
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function groupRecordsByProject(records = []) {
  const groups = new Map();
  records.forEach((record) => {
    const key = String(
      record.projectId || record.projectRequestId || record.projectName || "unknown",
    );
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        projectId: record.projectId || null,
        projectRequestId: record.projectRequestId || null,
        projectName: record.projectName || record.title || "Project",
        projectLocation: record.projectLocation || "",
        records: [],
      });
    }
    groups.get(key).records.push(record);
  });
  return Array.from(groups.values());
}

function CompanyProjectModal({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const handler = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-5 sm:p-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-amber-400">Project Details</p>
            <h3 className="mt-2 text-2xl font-black text-white">{title}</h3>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300">
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

function MaterialShortageRequestsPanel({ records = [], suppliers = [], isLoading, refresh }) {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [supplierSelections, setSupplierSelections] = useState({});
  const [notes, setNotes] = useState({});
  const [actionId, setActionId] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const groups = useMemo(() => groupRecordsByProject(records), [records]);

  const sendToSupplier = async (record) => {
    const supplierId = supplierSelections[record.id] || record.supplierId;

    if (!supplierId) {
      setMessage({
        type: "error",
        text: "Select a supplier before sending the shortage request.",
      });
      return;
    }

    try {
      setActionId(`supplier-${record.id}`);
      setMessage({ type: "", text: "" });

      await supplierAPI.sendMaterialShortageToSupplier(record.id, {
        supplierId: Number(supplierId),
        companyNote: notes[record.id] ?? record.companyNote ?? "",
      });

      setMessage({
        type: "success",
        text: `${record.materialName} shortage request sent to the supplier for pricing.`,
      });
      await refresh?.();
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Failed to send the shortage request to supplier.",
      });
    } finally {
      setActionId("");
    }
  };

  const rejectRequest = async (record) => {
    try {
      setActionId(`reject-${record.id}`);
      setMessage({ type: "", text: "" });

      await supplierAPI.rejectMaterialShortage(record.id, {
        companyNote: notes[record.id] ?? record.companyNote ?? "",
      });

      setMessage({
        type: "success",
        text: `${record.materialName} shortage request rejected.`,
      });
      await refresh?.();
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Failed to reject the shortage request.",
      });
    } finally {
      setActionId("");
    }
  };

  const paySupplierAdvance = async (record) => {
    try {
      setActionId(`advance-${record.id}`);
      setMessage({ type: "", text: "" });

      const response =
        await supplierAPI.payMaterialShortageSupplierAdvance(record.id);

      setMessage({
        type: "success",
        text:
          response?.message ||
          `${record.materialName} supplier 50% advance paid. Delivery is now unlocked.`,
      });
      await refresh?.();
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Failed to pay the supplier advance.",
      });
    } finally {
      setActionId("");
    }
  };

  const paySupplierBalance = async (record) => {
    try {
      setActionId(`balance-${record.id}`);
      setMessage({ type: "", text: "" });

      const response =
        await supplierAPI.payMaterialShortageSupplierBalance(record.id);

      setMessage({
        type: "success",
        text:
          response?.message ||
          `${record.materialName} supplier balance paid successfully.`,
      });
      await refresh?.();
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Failed to pay the supplier balance.",
      });
    } finally {
      setActionId("");
    }
  };

  return (
    <>
      <section className="rounded-[2rem] border border-amber-500/20 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
              Supervisor Requests
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-white">
              Material Shortage Requests
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Review the supervisor request, send it to a supplier for pricing, wait for client payment, then pay the supplier advance and track delivery.
            </p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"
          >
            <RefreshCcw size={16} /> Refresh
          </button>
        </div>

        {message.text && (
          <div
            className={`mb-5 rounded-2xl border p-4 text-sm font-bold ${
              message.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {message.text}
          </div>
        )}

        {isLoading ? (
          <LoadingState title="Loading supervisor material shortage requests..." />
        ) : groups.length === 0 ? (
          <EmptyState title="No supervisor material shortage requests found." />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => {
              const waitingSupplier = group.records.filter(
                (record) =>
                  String(record.status || "").toLowerCase() === "sent_to_supplier",
              ).length;
              const waitingClient = group.records.filter(
                (record) =>
                  String(record.status || "").toLowerCase() === "payment_requested",
              ).length;
              const verified = group.records.filter(
                (record) =>
                  String(record.status || "").toLowerCase() === "verified",
              ).length;

              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => setSelectedGroup(group)}
                  className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60"
                >
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                    Project #{group.projectId || group.projectRequestId || group.key}
                  </p>
                  <h3 className="mt-2 text-xl font-black text-white">
                    {group.projectName}
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    {group.projectLocation || "Location not specified"}
                  </p>
                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <FinanceDetail label="Supplier Price" value={waitingSupplier} />
                    <FinanceDetail label="Client Payment" value={waitingClient} />
                    <FinanceDetail label="Verified" value={verified} />
                  </div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300">
                    <span>Review shortages</span><span>→</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {selectedGroup && (
        <CompanyProjectModal
          title={selectedGroup.projectName}
          subtitle="Supervisor shortage → supplier price → client payment → supplier payment → delivery"
          onClose={() => setSelectedGroup(null)}
        >
          <div className="space-y-4">
            {selectedGroup.records.map((record) => {
              const status = String(record.status || "pending").toLowerCase();
              const quoteStatus = String(
                record.shortageQuoteStatus || record.shortage_quote_status || "not_requested",
              ).toLowerCase();
              const paymentStatus = String(
                record.paymentStatus || record.payment_status || "not_requested",
              ).toLowerCase();
              const supplierPaymentStatus = String(
                record.shortageSupplierPaymentStatus ||
                  record.shortage_supplier_payment_status ||
                  "not_paid",
              ).toLowerCase();

              const requestedQuantity = Number(record.requestedQuantity || 0);
              const unitPrice = Number(record.shortageUnitPrice || 0);
              const totalAmount = Number(record.shortageTotalAmount || 0);
              const supplierPaidAmount = Number(
                record.shortageSupplierPaidAmount || 0,
              );
              const supplierBalance = Math.max(
                0,
                totalAmount - supplierPaidAmount,
              );

              const canSendSupplier = ["pending", "approved"].includes(status);
              const waitingSupplierPrice =
                status === "sent_to_supplier" && quoteStatus !== "submitted";
              const waitingClientPayment =
                status === "payment_requested" && paymentStatus !== "completed";
              const clientPaid = paymentStatus === "completed";
              const canPayAdvance =
                status === "paid" &&
                clientPaid &&
                !["advance_paid", "settled"].includes(supplierPaymentStatus);
              const advancePaid =
                ["advance_paid", "settled"].includes(supplierPaymentStatus);
              const canPayBalance =
                status === "verified" &&
                clientPaid &&
                supplierPaymentStatus !== "settled" &&
                supplierBalance > 0.01;
              const closed = ["rejected"].includes(status);

              return (
                <div
                  key={record.id}
                  className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                        Requested by {record.supervisorName}
                      </p>
                      <h4 className="mt-1 text-xl font-black text-white">
                        {record.materialName}
                      </h4>
                      <p className="mt-2 text-sm text-slate-300">
                        Required: <strong>{requestedQuantity} {record.unit || ""}</strong>
                      </p>
                      {record.note && (
                        <p className="mt-2 text-sm text-slate-400">
                          Supervisor note: {record.note}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 text-xs font-bold">
                      <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-blue-300">
                        {status.replaceAll("_", " ")}
                      </span>
                      <span className="rounded-full border border-slate-700 px-3 py-1 text-slate-300">
                        Supplier: {record.supplierName || "Not selected"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-4">
                    <FinanceDetail
                      label="Shortage Qty"
                      value={`${requestedQuantity} ${record.unit || ""}`}
                    />
                    <FinanceDetail
                      label="Supplier Price"
                      value={unitPrice > 0 ? formatFullCurrency(unitPrice) : "Waiting"}
                    />
                    <FinanceDetail
                      label="Total Amount"
                      value={totalAmount > 0 ? formatFullCurrency(totalAmount) : "Waiting"}
                    />
                    <FinanceDetail
                      label="Supplier Paid"
                      value={totalAmount > 0 ? formatFullCurrency(supplierPaidAmount) : "-"}
                    />
                  </div>

                  {canSendSupplier && !closed && (
                    <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                      <p className="mb-3 text-sm font-extrabold text-white">
                        Company Review
                      </p>
                      <div className="grid gap-3 lg:grid-cols-[1fr_1.4fr_auto_auto]">
                        <select
                          value={supplierSelections[record.id] || record.supplierId || ""}
                          onChange={(event) =>
                            setSupplierSelections((current) => ({
                              ...current,
                              [record.id]: event.target.value,
                            }))
                          }
                          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                        >
                          <option value="">Select supplier</option>
                          {suppliers.map((supplier) => (
                            <option key={supplier.id} value={supplier.id}>
                              {supplier.title || supplier.supplierName || supplier.supplierEmail}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          value={notes[record.id] ?? record.companyNote ?? ""}
                          onChange={(event) =>
                            setNotes((current) => ({
                              ...current,
                              [record.id]: event.target.value,
                            }))
                          }
                          placeholder="Company note to supplier"
                          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                        />

                        <button
                          type="button"
                          disabled={Boolean(actionId)}
                          onClick={() => sendToSupplier(record)}
                          className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                        >
                          {actionId === `supplier-${record.id}`
                            ? "Sending..."
                            : "Send to Supplier"}
                        </button>

                        <button
                          type="button"
                          disabled={Boolean(actionId)}
                          onClick={() => rejectRequest(record)}
                          className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-extrabold text-red-300 disabled:opacity-50"
                        >
                          {actionId === `reject-${record.id}` ? "Rejecting..." : "Reject"}
                        </button>
                      </div>
                    </div>
                  )}

                  {waitingSupplierPrice && (
                    <div className="mt-5 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4">
                      <p className="font-extrabold text-blue-300">
                        Waiting for Supplier Price
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        The selected supplier must enter the unit price. The client payment request will be created only after the supplier submits the price.
                      </p>
                    </div>
                  )}

                  {quoteStatus === "submitted" && totalAmount > 0 && (
                    <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-slate-200">
                      Supplier quotation received: <strong className="text-white">{formatFullCurrency(unitPrice)}</strong> per {record.unit || "unit"} · Total: <strong className="text-amber-300">{formatFullCurrency(totalAmount)}</strong>
                    </div>
                  )}

                  {waitingClientPayment && (
                    <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                      <p className="font-extrabold text-amber-300">
                        Waiting for Client Payment
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        The supplier price has been sent to the client. Supplier delivery remains locked until the client pays and the company pays the supplier advance.
                      </p>
                    </div>
                  )}

                  {canPayAdvance && (
                    <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                      <p className="font-extrabold text-emerald-300">
                        Client Paid — Pay Supplier 50% Advance
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        Client payment: {formatFullCurrency(totalAmount)}. Pay the supplier advance of {formatFullCurrency(totalAmount * 0.5)} to unlock delivery.
                      </p>
                      <button
                        type="button"
                        disabled={Boolean(actionId)}
                        onClick={() => paySupplierAdvance(record)}
                        className="mt-4 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                      >
                        {actionId === `advance-${record.id}`
                          ? "Paying..."
                          : `Pay 50% Advance (${formatFullCurrency(totalAmount * 0.5)})`}
                      </button>
                    </div>
                  )}

                  {advancePaid && status !== "verified" && (
                    <div className="mt-5 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm text-blue-100">
                      Supplier advance paid · Delivery status: <strong>{String(record.supplierStatus || "pending").replaceAll("_", " ")}</strong>
                      {record.shortageSupplierAdvanceTransactionRef && (
                        <span> · Ref: <strong>{record.shortageSupplierAdvanceTransactionRef}</strong></span>
                      )}
                    </div>
                  )}

                  {canPayBalance && (
                    <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                      <p className="font-extrabold text-emerald-300">
                        Supervisor Verified — Final Supplier Balance Due
                      </p>
                      <p className="mt-1 text-sm text-slate-300">
                        Remaining supplier balance: {formatFullCurrency(supplierBalance)}
                      </p>
                      <button
                        type="button"
                        disabled={Boolean(actionId)}
                        onClick={() => paySupplierBalance(record)}
                        className="mt-4 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                      >
                        {actionId === `balance-${record.id}`
                          ? "Paying..."
                          : `Pay Final Balance (${formatFullCurrency(supplierBalance)})`}
                      </button>
                    </div>
                  )}

                  {supplierPaymentStatus === "settled" && (
                    <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm font-extrabold text-emerald-300">
                      Supplier fully paid · Shortage procurement financially settled.
                    </div>
                  )}

                  {closed && (
                    <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
                      This shortage request was rejected.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CompanyProjectModal>
      )}
    </>
  );
}

function ProjectDailyRecordsPanel({ records = [], type, isLoading, refresh }) {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const groups = useMemo(() => groupRecordsByProject(records), [records]);
  const isLabor = type === "labor";
  const title = isLabor ? "Labor Attendance" : "Safety & Quality";
  const description = isLabor
    ? "Day-by-day attendance saved by supervisors, grouped by project."
    : "Day-by-day supervisor safety and quality reports, grouped by project.";

  const dateLabel = (record) => {
    const value = isLabor ? record.attendanceDate : record.createdAt || record.raw?.created_at;
    if (!value) return "Not dated";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("en-GB");
  };

  return (
    <>
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div><h2 className="text-2xl font-extrabold text-white">{title}</h2><p className="mt-1 text-sm text-slate-400">{description}</p></div>
          <button type="button" onClick={refresh} className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"><RefreshCcw size={16}/> Refresh</button>
        </div>
        {isLoading ? <LoadingState title={`Loading ${title.toLowerCase()}...`} /> : groups.length === 0 ? <EmptyState title={`No ${title.toLowerCase()} records found.`} /> : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <button key={group.key} type="button" onClick={() => setSelectedGroup(group)} className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project #{group.projectId || group.key}</p>
                <h3 className="mt-2 text-xl font-black text-white">{group.projectName}</h3>
                <p className="mt-2 text-sm text-slate-400">{group.records.length} saved day{group.records.length === 1 ? "" : "s"}</p>
                <p className="mt-4 text-sm font-bold text-amber-300">View day-by-day records →</p>
              </button>
            ))}
          </div>
        )}
      </section>
      {selectedGroup && (
        <CompanyProjectModal title={selectedGroup.projectName} subtitle={description} onClose={() => setSelectedGroup(null)}>
          <div className="space-y-3">
            {[...selectedGroup.records].sort((a,b) => (Date.parse(isLabor ? b.attendanceDate : b.createdAt || b.raw?.created_at || "") || 0) - (Date.parse(isLabor ? a.attendanceDate : a.createdAt || a.raw?.created_at || "") || 0)).map((record) => (
              <div key={record.id} className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5">
                <div className="flex flex-wrap justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">{dateLabel(record)}</p><h4 className="mt-1 font-extrabold text-white">Supervisor: {record.supervisorName || "Supervisor"}</h4></div>{!isLabor && <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-bold text-slate-300">{record.status || "open"}</span>}</div>
                {isLabor ? (
                  <div className="mt-4 grid gap-3 sm:grid-cols-4"><FinanceDetail label="Total" value={record.totalWorkers}/><FinanceDetail label="Present" value={record.presentWorkers}/><FinanceDetail label="Absent" value={record.absentWorkers}/><FinanceDetail label="Overtime" value={`${record.overtimeHours} h`}/></div>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-3"><FinanceDetail label="Type" value={record.issueType}/><FinanceDetail label="Severity" value={record.severity}/><FinanceDetail label="Status" value={record.status}/></div>
                )}
                <p className="mt-4 text-sm leading-6 text-slate-300">{record.note || record.description || "No additional note."}</p>
              </div>
            ))}
          </div>
        </CompanyProjectModal>
      )}
    </>
  );
}

function GenericModule({
  activeModule,
  projects,
  materialRequests,
  suppliers,
  reports,
  documents,
  safetyReports,
  laborRecords,
  isLoading,
  openMaterial,
  openProgress,
  refresh,
}) {
  const [title, description] = moduleInfo[activeModule] || moduleInfo.dashboard;

const completedProjectsList = useMemo(() => {
    const list = (projects || []).filter((p) => {
      const progress = Number(p.progress || p.progress_percentage || 0);
      const status = String(p.status || p.project_status || "").toLowerCase();
      const stage = String(p.stage || p.current_stage || "").toLowerCase();
      
      return (
        progress >= 100 ||
        status.includes("complete") ||
        status.includes("completed") ||
        status.includes("done") ||
        status.includes("finish") ||
        stage.includes("complete")
      );
    }).map((p) => {
      // Backend maybe reports API-la rating anuppirukalam, so cross-check panrom
      const reportMatch = (reports || []).find(r => 
        String(r.id) === String(p.id) || 
        String(r.raw?.project_id) === String(p.id)
      );

      return {
        ...p,
        rating: p.rating || p.raw?.rating || reportMatch?.raw?.rating || reportMatch?.raw?.client_rating || null,
        client_review: p.client_review || p.raw?.client_review || p.raw?.review || reportMatch?.raw?.client_review || reportMatch?.raw?.review || null
      };
    });

    // Intha log-ah F12 amukki Console-la paarunga
    console.log("🛠️ FINAL COMPLETED PROJECTS DATA:", list);
    return list;
  }, [projects, reports]);

  if (activeModule === "reports") {
    return (
      <section className="space-y-6">
        <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-extrabold text-white">Completed Projects & Performance Reports</h2>
              <p className="mt-1 text-sm text-slate-400">
                View completed construction projects, client star ratings, and feedback reviews.
              </p>
            </div>
            <button
              type="button"
              onClick={refresh}
              className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
            >
              <RefreshCcw size={17} /> Refresh Reports
            </button>
          </div>

          {isLoading ? (
            <LoadingState title="Loading completed projects..." />
          ) : completedProjectsList.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
              No completed projects found yet. Projects will appear here once progress reaches 100%.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {completedProjectsList.map((project) => (
                <div
                  key={project.id}
                  className="rounded-3xl border border-emerald-500/40 bg-emerald-950/10 p-5 shadow-lg space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                        Project #{project.id}
                      </p>
                      <h3 className="mt-1 text-xl font-black text-white">{project.name}</h3>
                      <p className="mt-1 text-sm text-amber-400">Client: {project.client}</p>
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/20 px-3 py-1 text-xs font-extrabold text-emerald-300">
                      Completed 100%
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 border-t border-slate-800/80 pt-3">
                    <p>Location: <strong className="text-white">{project.location || "N/A"}</strong></p>
                    <p>Budget: <strong className="text-white">{formatCurrency(project.budget)}</strong></p>
                    <p>Supervisor: <strong className="text-emerald-400">{project.assignedSupervisorName || "Not assigned"}</strong></p>
                  </div>

                  {/* Client Rating & Feedback */}
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                      Client Rating & Review
                    </p>
                    {project.rating ? (
                      <>
                        <div className="mt-1.5 flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <span key={s}>
                              {s <= Number(project.rating) ? "★" : "☆"}
                            </span>
                          ))}
                          <span className="ml-1 text-xs font-bold text-white">({project.rating}/5)</span>
                        </div>
                        {project.client_review && (
                          <p className="mt-2 text-xs leading-relaxed text-slate-200 italic">
                            "{project.client_review}"
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mt-1 text-xs text-slate-400 italic">
                        Waiting for client rating and review submission.
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // Fallback for other generic modules
  const moduleData = {
    materials: {
      records: materialRequests,
      empty: "No material requests found from database.",
      actions: [["Create Material Request", openMaterial]],
    },
    suppliers: {
      records: suppliers,
      empty: "No suppliers found from database.",
      actions: [],
    },
    documents: {
      records: documents,
      empty: "No documents found from database.",
      actions: [],
    },
    safety: {
      records: safetyReports,
      empty: "No safety or quality records found from database.",
      actions: [],
    },
    labor: {
      records: laborRecords,
      empty: "No labor attendance records found from database.",
      actions: [],
    },
  };

  const current = moduleData[activeModule] || {
    records: projects,
    empty: "No records found from database.",
    actions: [["Update Progress", openProgress]],
  };

  return (
    <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-2xl font-extrabold text-white">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{description}</p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
        >
          <RefreshCcw size={17} /> Refresh
        </button>
      </div>

      {current.actions.length > 0 && (
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          {current.actions.map(([label, action]) => (
            <button
              key={label}
              type="button"
              onClick={action}
              className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left font-bold text-slate-200 transition hover:-translate-y-1 hover:border-amber-500 hover:text-amber-400"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {isLoading && <LoadingState title="Loading records from database..." />}

      {!isLoading && current.records.length === 0 && (
        <EmptyState title={current.empty} />
      )}

      {!isLoading && current.records.length > 0 && (
        <div className="grid gap-5 lg:grid-cols-3">
          {current.records.map((record) => (
            <div
              key={record.id}
              className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
            >
              <h3 className="font-extrabold text-white">{record.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {record.description}
              </p>
              {record.status && (
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                  {record.status}
                </p>
              )}
              {record.createdAt && (
                <p className="mt-2 text-xs text-slate-500">
                  {isNaN(Date.parse(record.createdAt))
                    ? record.createdAt
                    : new Date(record.createdAt).toLocaleString()}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
function Modal({ title, children, close }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-8 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[2rem] border border-slate-800 bg-[#0F172A] p-6 shadow-2xl shadow-black">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
              SiteVision
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">{title}</h2>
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

function ProjectDetails({ project }) {
  // 1. Stages Parse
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

  // 2. Supervisor saved Stage Progress Map Parse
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
        <h3 className="text-3xl font-extrabold text-white">{project.name}</h3>
        <p className="mt-2 font-bold text-amber-400">{project.client}</p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <p className="text-slate-300">
            Location: {project.location || "Not specified"}
          </p>
          <p className="text-slate-300">
            Current Stage:{" "}
            <span className="font-extrabold text-amber-300">
              {project.stage}
            </span>
          </p>
          <p className="text-slate-300">
            Budget: {formatCurrency(project.budget)}
          </p>
          <p className="text-slate-300">Timeline: {project.timeline}</p>
          <p className="text-slate-300">Status: {project.status}</p>
          <p className="text-slate-300">
            Supervisor:{" "}
            <span className="font-bold text-white">
              {project.assignedSupervisorName || "Not assigned"}
            </span>
          </p>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-semibold text-slate-400">Overall Progress</span>
            <span className="font-extrabold text-amber-400">
              {project.progress}%
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{ width: `${Math.min(project.progress, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Stage-wise Progress Cards */}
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

                <h4 className="mt-3 truncate text-base font-extrabold text-white" title={stageName}>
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

      {/* In-built Daily Labor Attendance Section 👇 */}
      <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 shadow-lg">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Latest Site Labor Attendance
          </p>
          <span className="text-xs text-slate-400">
            {new Date().toLocaleDateString("en-GB")}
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
  accept,
  reject,
  message,
  onSendToSuppliers,
}) {
  const hasQuotation = Boolean(request.quotationId);
  const quotationStatus = normalizeStatus(request.quotationStatus);

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-start">
          <div>
            <h3 className="text-2xl font-extrabold text-white">
              {request.title}
            </h3>
            <p className="mt-2 text-sm text-amber-400">
              Client: {request.clientName}
            </p>
          </div>
          <StatusBadge status={request.status} />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <p className="text-slate-300">
            Location: {request.location || "Not specified"}
          </p>
          <p className="text-slate-300">
            Project Type: {request.projectType || "Not specified"}
          </p>
          <p className="text-slate-300">
            Site Size: {request.siteSize || "Not specified"}
          </p>
          <p className="text-slate-300">
            Number of Floors: {request.numberOfFloors || "Not specified"}
          </p>
          <p className="capitalize text-slate-300">
            Visit Status: {request.visitStatus || "not assigned"}
          </p>
          {request.expectedStartDate && (
            <p className="text-slate-300">
              Expected Start:{" "}
              {new Date(request.expectedStartDate).toLocaleDateString()}
            </p>
          )}
        </div>

        {request.description && (
          <p className="mt-5 leading-7 text-slate-300">{request.description}</p>
        )}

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

        <SiteVisitReportCard
          request={request}
          onSendToSuppliers={onSendToSuppliers}
        />

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={message}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
          >
            Message Client
          </button>

          {request.status === "pending" && (
            <>
              <button
                type="button"
                onClick={accept}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-black transition hover:bg-emerald-400"
              >
                Confirm for Site Visit
              </button>
              <button
                type="button"
                onClick={reject}
                className="rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-400"
              >
                Reject
              </button>
            </>
          )}
        </div>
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
              <p className="mt-1 text-sm capitalize text-slate-300">
                Status: {quotationStatus || "draft"}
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
        </div>
      )}
    </div>
  );
}

function MessageThread({
  request,
  messages,
  replyMessage,
  messageError,
  setReplyMessage,
  sendReply,
  messageFiles,
  onFileUpload,
  onRemoveFile,
}) {
  const fileInputId = `company-chat-file-input-${
    request.requestId || request.id
  }`;

  const openFilePicker = () => {
    document.getElementById(fileInputId)?.click();
  };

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
      <p className="mb-5 text-slate-400">
        Request:{" "}
        <span className="text-amber-400">
          {request.title || request.projectTitle || "Project Request"}
        </span>
      </p>

      {messageError && (
        <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {messageError}
        </div>
      )}

      <div className="max-h-80 space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
        {messages.length === 0 ? (
          <p className="text-slate-400">
            No messages found from database. Send a reply to start the
            conversation.
          </p>
        ) : (
          messages.map((message) => {
            const senderRole =
              message.senderRole || message.sender_role || message.role || "";

            const senderName =
              message.senderName ||
              message.sender_name ||
              message.full_name ||
              "User";

            const body = message.message || message.body || message.text || "";
            const createdAt = message.createdAt || message.created_at || "";
            const attachments = message.attachments || [];

            return (
              <div
                key={message.id || `${senderName}-${createdAt}`}
                className={`max-w-[85%] rounded-2xl p-4 ${
                  senderRole === "construction_company"
                    ? "ml-auto bg-amber-500 text-black"
                    : "mr-auto bg-slate-800 text-white"
                }`}
              >
                <p className="text-xs font-bold opacity-70">{senderName}</p>

                {body && <p className="mt-2 text-sm font-semibold">{body}</p>}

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

      <form onSubmit={sendReply} className="mt-5">
        <textarea
          value={replyMessage}
          onChange={(event) => setReplyMessage(event.target.value)}
          placeholder="Type your reply to the client"
          rows="4"
          className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        />

        <input
          id={fileInputId}
          type="file"
          multiple
          accept="image/*"
          onChange={onFileUpload}
          className="hidden"
        />

        {messageFiles.length > 0 && (
          <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="mb-3 text-sm font-extrabold text-amber-300">
              Selected Photos
            </p>

            <div className="space-y-2">
              {messageFiles.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {file.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveFile(index)}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-red-500/10 px-3 py-1 text-xs font-bold text-red-300 transition hover:bg-red-500 hover:text-white"
                  >
                    <Trash2 size={13} />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={openFilePicker}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 py-3 font-bold text-slate-200 transition hover:border-amber-500 hover:text-amber-400"
          >
            <ImagePlus size={18} />
            Share Photos
          </button>

          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
          >
            Send Reply <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}

function QuickCreate({ openMaterial, openProgress }) {
  const actions = [
    ["Request Materials", Truck, openMaterial],
    ["Update Progress", Activity, openProgress],
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {actions.map(([label, Icon, action]) => (
        <button
          key={label}
          type="button"
          onClick={action}
          className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-left transition hover:-translate-y-1 hover:border-amber-500/60"
        >
          <Icon className="text-amber-400" size={30} />
          <h3 className="mt-4 text-xl font-extrabold text-white">{label}</h3>
          <p className="mt-2 text-sm text-slate-400">
            This action saves through backend API when connected.
          </p>
        </button>
      ))}
    </div>
  );
}

function MaterialForm({ form, setForm, submit, projects, error, success }) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
          {success}
        </div>
      )}

      <select
        value={form.projectId}
        onChange={(event) => update("projectId", event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      >
        <option value="">Select project from database</option>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
      <input
        type="text"
        value={form.material}
        onChange={(event) => update("material", event.target.value)}
        placeholder="Material name"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      />
      <input
        type="text"
        value={form.quantity}
        onChange={(event) => update("quantity", event.target.value)}
        placeholder="Quantity"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      />
      <textarea
        value={form.note}
        onChange={(event) => update("note", event.target.value)}
        placeholder="Additional note"
        rows="4"
        className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
      />
      <button
        type="submit"
        className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
      >
        Send Material Request
      </button>
    </form>
  );
}

function ProgressForm({
  form,
  setForm,
  submit,
  projects,
  supervisors = [],
  error,
  success,
}) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-red-300">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-300">
          {success}
        </div>
      )}

      <select
        value={form.projectId}
        onChange={(event) => update("projectId", event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      >
        <option value="">Select project from database</option>
        {projects.map((project) => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>
      <select
        value={form.supervisorId || ""}
        onChange={(event) => update("supervisorId", event.target.value)}
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
      >
        <option value="">Optional: select assigned supervisor</option>
        {supervisors.map((supervisor) => (
          <option key={supervisor.id} value={supervisor.id}>
            {supervisor.name} - {supervisor.email}
          </option>
        ))}
      </select>
      <input
        type="number"
        min="0"
        max="100"
        value={form.progress}
        onChange={(event) => update("progress", event.target.value)}
        placeholder="Progress percentage"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      />
      <input
        type="text"
        value={form.stage}
        onChange={(event) => update("stage", event.target.value)}
        placeholder="Current stage"
        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        required
      />
      <textarea
        value={form.note}
        onChange={(event) => update("note", event.target.value)}
        placeholder="Progress note"
        rows="4"
        className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
      />
      <button
        type="submit"
        className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
      >
        Save Progress Update
      </button>
    </form>
  );
}

function CompanySupplierDeliveriesPanel({ orders = [], isLoading, error, refresh }) {
  const [selectedProject, setSelectedProject] = useState(null);

  const projectGroups = useMemo(() => {
    const groups = new Map();
    orders.forEach((order) => {
      const key = String(order.projectRequestId || order.project_request_id || order.projectTitle || order.project_title || "project");
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          projectRequestId: order.projectRequestId || order.project_request_id || null,
          projectTitle: order.projectTitle || order.project_title || "Project",
          clientName: order.clientName || order.client_name || "Client",
          supervisorName: order.supervisorName || order.supervisor_name || "Supervisor",
          orders: [],
        });
      }
      groups.get(key).orders.push(order);
    });
    return Array.from(groups.values());
  }, [orders]);

  const activeSelectedProject = selectedProject
    ? projectGroups.find((group) => group.key === selectedProject.key) || selectedProject
    : null;

  return (
    <>
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Supplier Payments & Delivery Tracking</h2>
            <p className="mt-1 text-sm text-slate-400">Projects are grouped into cards. Open a project to pay suppliers and review every material delivery and supervisor verification.</p>
          </div>
          <button type="button" onClick={refresh} className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"><RefreshCcw size={16}/> Refresh Now</button>
        </div>
        {error && <div className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-bold text-red-300">{error}</div>}
        {isLoading ? <LoadingState title="Loading supplier delivery projects..." /> : projectGroups.length === 0 ? <EmptyState title="No supplier final orders found." /> : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projectGroups.map((group) => {
              const orderTotal = group.orders.reduce((sum, order) => sum + Number(order.orderTotal || order.order_total || 0), 0);
              const paid = group.orders.reduce((sum, order) => sum + Number(order.supplierPaidAmount || order.supplier_paid_amount || 0), 0);
              const items = group.orders.flatMap((order) => order.items || []);
              const verified = items.filter((item) => String(item.supervisorConfirmationStatus || item.supervisor_confirmation_status || "").toLowerCase() === "confirmed").length;
              return (
                <button key={group.key} type="button" onClick={() => setSelectedProject(group)} className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60">
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project #{group.projectRequestId || group.key}</p>
                  <h3 className="mt-2 text-xl font-black text-white">{group.projectTitle}</h3>
                  <p className="mt-1 text-sm text-slate-400">{group.orders.length} supplier order{group.orders.length === 1 ? "" : "s"}</p>
                  <div className="mt-5 grid grid-cols-2 gap-3"><FinanceDetail label="Order Total" value={formatCompactCurrency(orderTotal)}/><FinanceDetail label="Paid" value={formatCompactCurrency(paid)}/><FinanceDetail label="Items" value={items.length}/><FinanceDetail label="Verified" value={`${verified}/${items.length}`}/></div>
                  <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300"><span>Open payment & delivery details</span><span>→</span></div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {activeSelectedProject && (
        <CompanyProjectModal title={activeSelectedProject.projectTitle} subtitle="Supplier payments, delivery status, and supervisor verification" onClose={() => setSelectedProject(null)}>
          <CompanySupplierDeliveryDetailsPanel orders={activeSelectedProject.orders} isLoading={false} error="" refresh={refresh} compactHeader />
        </CompanyProjectModal>
      )}
    </>
  );
}

function CompanySupplierDeliveryDetailsPanel({
  orders = [],
  isLoading,
  error,
  refresh,
}) {
  const [paymentTarget, setPaymentTarget] = useState(null);
  const [paymentForm, setPaymentForm] = useState({
    cardHolder: "",
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    note: "",
  });
  const [paymentMessage, setPaymentMessage] = useState({
    type: "",
    text: "",
  });
  const [isPaying, setIsPaying] = useState(false);

  const formatDate = (value) => {
    if (!value) return "Not arranged";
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
    if (
      ["confirmed", "completed", "fully_paid", "advance_paid"].includes(status)
    ) {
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

  const sanitizeCardNumber = (value) =>
    String(value || "")
      .replace(/\D/g, "")
      .slice(0, 16);

  const formatCardNumber = (value) =>
    sanitizeCardNumber(value).replace(/(\d{4})(?=\d)/g, "$1 ");

  const formatExpiryDate = (value) => {
    const digits = String(value || "")
      .replace(/\D/g, "")
      .slice(0, 4);

    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const openPayment = (order, phase) => {
    setPaymentMessage({ type: "", text: "" });
    setPaymentForm({
      cardHolder: "",
      cardNumber: "",
      expiryDate: "",
      cvv: "",
      note: "",
    });
    setPaymentTarget({ order, phase });
  };

  const closePayment = () => {
    if (isPaying) return;
    setPaymentTarget(null);
    setPaymentMessage({ type: "", text: "" });
  };

  const submitSupplierPayment = async (event) => {
    event.preventDefault();
    if (!paymentTarget?.order?.id) return;

    const cardDigits = sanitizeCardNumber(paymentForm.cardNumber);

    if (String(paymentForm.cardHolder || "").trim().length < 2) {
      setPaymentMessage({
        type: "error",
        text: "Enter the card holder name.",
      });
      return;
    }

    if (cardDigits.length !== 16) {
      setPaymentMessage({
        type: "error",
        text: "Card number must contain 16 digits.",
      });
      return;
    }

    const expiryDate = formatExpiryDate(paymentForm.expiryDate);
    const expiryMatch = expiryDate.match(/^(\d{2})\/(\d{2})$/);
    const expiryMonth = expiryMatch ? Number(expiryMatch[1]) : 0;

    if (!expiryMatch || expiryMonth < 1 || expiryMonth > 12) {
      setPaymentMessage({
        type: "error",
        text: "Expiry date must use a valid MM/YY format.",
      });
      return;
    }

    if (!/^\d{3,4}$/.test(String(paymentForm.cvv || ""))) {
      setPaymentMessage({
        type: "error",
        text: "CVV must contain 3 or 4 digits.",
      });
      return;
    }

    try {
      setIsPaying(true);
      setPaymentMessage({ type: "", text: "" });

      const payload = {
        ...paymentForm,
        cardNumber: cardDigits,
        expiryDate,
      };

      if (paymentTarget.phase === "advance") {
        await supplierAPI.paySupplierOrderAdvance(
          paymentTarget.order.id,
          payload,
        );
      } else {
        await supplierAPI.paySupplierOrderBalance(
          paymentTarget.order.id,
          payload,
        );
      }

      setPaymentMessage({
        type: "success",
        text:
          paymentTarget.phase === "advance"
            ? "50% supplier advance paid successfully."
            : "Remaining supplier balance paid successfully.",
      });

      await refresh();

      window.setTimeout(() => {
        setPaymentTarget(null);
        setPaymentMessage({ type: "", text: "" });
      }, 700);
    } catch (paymentError) {
      setPaymentMessage({
        type: "error",
        text: paymentError.message || "Supplier payment failed.",
      });
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <>
      <section className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-extrabold text-white">
              Supplier Payments & Delivery Tracking
            </h2>
            <p className="mt-1 max-w-4xl text-sm text-slate-400">
              Pay the 50% supplier advance after project approval. Supplier
              delivery is unlocked after that payment. Once every delivered
              material is verified by the supervisor, pay the remaining balance.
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

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
            Loading supplier deliveries...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
            No final supplier orders have been created yet.
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => {
              const totalItems = Number(
                order.deliverySummary?.totalItems || order.items?.length || 0,
              );
              const activeOrderItems = (order.items || []).filter(
                (item) =>
                  String(item.status || "").toLowerCase() !== "cancelled",
              );
              const activeItems = activeOrderItems.length;
              const verifiedItems = activeOrderItems.filter(
                (item) =>
                  String(
                    item.supervisorConfirmationStatus || "",
                  ).toLowerCase() === "confirmed",
              ).length;
              const issueItems = activeOrderItems.filter(
                (item) =>
                  String(
                    item.supervisorConfirmationStatus || "",
                  ).toLowerCase() === "issue_reported",
              ).length;
              const paidAmount = Number(order.supplierPaidAmount || 0);
              const pendingAmount = Number(order.supplierPendingAmount || 0);
              const orderTotal = Number(order.orderTotal || 0);
              const advanceRequired = Math.round(orderTotal * 50) / 100;
              const advancePaid =
                Boolean(order.advancePaid) ||
                paidAmount + 0.01 >= advanceRequired;
              const fullyVerified =
                activeItems > 0 &&
                verifiedItems === activeItems &&
                issueItems === 0;
              const fullyPaid = pendingAmount <= 0.01;

              return (
                <article
                  key={order.id}
                  className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1120]"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-start">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                        Project #{order.projectRequestId || "-"} • Order #
                        {order.id}
                      </p>
                      <h3 className="mt-2 text-xl font-extrabold text-white">
                        {order.projectTitle || "Construction Project"}
                      </h3>
                      <p className="mt-2 text-sm text-slate-400">
                        Supplier: {order.supplierName || "Supplier"} • Client:{" "}
                        {order.clientName || "Client"} • Supervisor:{" "}
                        {order.supervisorName || "Not assigned"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold ${badgeClass(
                          order.status,
                        )}`}
                      >
                        {label(order.status)}
                      </span>
                      <span
                        className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold ${badgeClass(
                          fullyPaid
                            ? "fully_paid"
                            : advancePaid
                              ? "advance_paid"
                              : "unpaid",
                        )}`}
                      >
                        {fullyPaid
                          ? "Fully Paid"
                          : advancePaid
                            ? "50% Advance Paid"
                            : "Waiting for 50% Advance"}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-5">
                    <FinanceDetail
                      label="Order Total"
                      value={formatFullCurrency(orderTotal)}
                    />
                    <FinanceDetail
                      label="Paid to Supplier"
                      value={formatFullCurrency(paidAmount)}
                    />
                    <FinanceDetail
                      label="Supplier Pending"
                      value={formatFullCurrency(pendingAmount)}
                    />
                    <FinanceDetail
                      label="Delivered"
                      value={`${order.deliverySummary?.deliveredItems || 0} / ${totalItems}`}
                    />
                    <FinanceDetail
                      label="Supervisor Verified"
                      value={`${verifiedItems} / ${activeItems}`}
                    />
                  </div>

                  <div className="flex flex-wrap gap-3 border-t border-slate-800 px-5 py-4">
                    {!advancePaid && !fullyPaid && (
                      <button
                        type="button"
                        onClick={() => openPayment(order, "advance")}
                        className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
                      >
                        <CreditCard size={17} />
                        Pay 50% Supplier Advance
                      </button>
                    )}

                    {advancePaid && !fullyPaid && !fullyVerified && (
                      <span className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-bold text-blue-300">
                        Waiting for supplier delivery and supervisor
                        verification
                      </span>
                    )}

                    {advancePaid && !fullyPaid && fullyVerified && (
                      <button
                        type="button"
                        onClick={() => openPayment(order, "final")}
                        className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-emerald-400"
                      >
                        <CreditCard size={17} />
                        Pay Remaining Supplier Balance
                      </button>
                    )}

                    {fullyPaid && (
                      <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-extrabold text-emerald-300">
                        Supplier order fully paid
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-slate-800 p-5">
                    {(order.items || []).map((item) => {
                      const totalQuantity =
                        Number(item.orderedNowQuantity || 0) +
                        Number(item.orderedLaterQuantity || 0);

                      return (
                        <div
                          key={item.id}
                          className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 xl:grid-cols-[1.2fr_0.8fr_0.8fr]"
                        >
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-400">
                              {item.stageName || "Project Stage"}
                            </p>
                            <p className="mt-1 font-extrabold text-white">
                              {item.itemName}
                            </p>
                            <p className="mt-2 text-sm text-slate-400">
                              Accepted quantity: {totalQuantity}{" "}
                              {item.unit || ""}
                            </p>
                            {item.deliveryNote && (
                              <p className="mt-2 text-sm text-slate-400">
                                Supplier note: {item.deliveryNote}
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Supplier status
                            </p>
                            <span
                              className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(
                                item.status,
                              )}`}
                            >
                              {label(item.status)}
                            </span>
                            <p className="mt-3 text-xs text-slate-500">
                              Delivery: {formatDate(item.deliveryDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">
                              Supervisor verification
                            </p>
                            <span
                              className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(
                                item.supervisorConfirmationStatus,
                              )}`}
                            >
                              {label(item.supervisorConfirmationStatus)}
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
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {paymentTarget && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={submitSupplierPayment}
            className="w-full max-w-xl rounded-[2rem] border border-slate-700 bg-[#070A0F] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                  Supplier Payment
                </p>
                <h3 className="mt-2 text-2xl font-black text-white">
                  {paymentTarget.phase === "advance"
                    ? "Pay 50% Supplier Advance"
                    : "Pay Remaining Supplier Balance"}
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  {paymentTarget.order.projectTitle} •{" "}
                  {paymentTarget.order.supplierName}
                </p>
              </div>
              <button
                type="button"
                onClick={closePayment}
                className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-xs text-slate-500">Order Total</p>
                <p className="mt-1 font-extrabold text-white">
                  {formatFullCurrency(paymentTarget.order.orderTotal)}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <p className="text-xs text-emerald-300">Payment Amount</p>
                <p className="mt-1 font-extrabold text-white">
                  {formatFullCurrency(
                    paymentTarget.phase === "advance"
                      ? Number(paymentTarget.order.orderTotal || 0) * 0.5
                      : Number(paymentTarget.order.supplierPendingAmount || 0),
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4">
              <input
                type="text"
                required
                value={paymentForm.cardHolder}
                onChange={(event) =>
                  setPaymentForm((current) => ({
                    ...current,
                    cardHolder: event.target.value,
                  }))
                }
                placeholder="Card holder name"
                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              />
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength="19"
                value={formatCardNumber(paymentForm.cardNumber)}
                onChange={(event) =>
                  setPaymentForm((current) => ({
                    ...current,
                    cardNumber: sanitizeCardNumber(event.target.value),
                  }))
                }
                placeholder="1111 2222 3333 4444"
                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength="5"
                  value={paymentForm.expiryDate}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      expiryDate: formatExpiryDate(event.target.value),
                    }))
                  }
                  placeholder="MM/YY"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  required
                  maxLength="4"
                  value={paymentForm.cvv}
                  onChange={(event) =>
                    setPaymentForm((current) => ({
                      ...current,
                      cvv: event.target.value.replace(/\D/g, "").slice(0, 4),
                    }))
                  }
                  placeholder="CVV"
                  className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                />
              </div>
              <textarea
                rows="3"
                value={paymentForm.note}
                onChange={(event) =>
                  setPaymentForm((current) => ({
                    ...current,
                    note: event.target.value,
                  }))
                }
                placeholder="Payment note (optional)"
                className="resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
              />
            </div>

            {paymentMessage.text && (
              <div
                className={`mt-4 rounded-xl border p-3 text-sm font-bold ${
                  paymentMessage.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-300"
                }`}
              >
                {paymentMessage.text}
              </div>
            )}

            <button
              type="submit"
              disabled={isPaying}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CreditCard size={18} />
              {isPaying
                ? "Processing Payment..."
                : paymentTarget.phase === "advance"
                  ? "Pay 50% Advance"
                  : "Pay Remaining Balance"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function StatusBadge({ status }) {
  const statusValue = String(status || "pending").toLowerCase();
  const className =
    statusValue === "accepted" || statusValue === "active"
      ? "bg-emerald-500/10 text-emerald-400"
      : statusValue === "rejected" || statusValue === "delayed"
        ? "bg-red-500/10 text-red-400"
        : "bg-amber-500/10 text-amber-400";

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${className}`}
    >
      {status}
    </span>
  );
}

function LoadingState({ title }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
      {title}
    </div>
  );
}

function EmptyState({ title }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
      {title}
    </div>
  );
}

function CompanyIssuesPanel() {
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
      ? `${existingReply}\n\nCompany Reply: ${userText}`
      : `Company Reply: ${userText}`;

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
                ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border border-red-500/30 bg-red-500/10 text-red-300"
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <form onSubmit={handleSubmitIssue} className="mt-4 space-y-4">
          <input
            type="text"
            placeholder="Issue Subject (e.g. Quotation or supplier sync error)"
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
            className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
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
                  className="space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-5"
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
                          ? "border border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                          : item.status === "Preparing to Solve"
                            ? "border border-blue-500/20 bg-blue-500/10 text-blue-400"
                            : "border border-amber-500/20 bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  {item.admin_reply && (
                    <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-200">
                      <p className="font-extrabold text-amber-400">
                        Conversation / Admin Reply:
                      </p>
                      <div className="whitespace-pre-wrap leading-6">
                        {item.admin_reply}
                      </div>
                    </div>
                  )}

                  <div className="space-y-3 border-t border-slate-800/80 pt-2">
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
                        Submitted on: {new Date(item.created_at).toLocaleString()}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          handleSendUserReply(item.id, item.admin_reply)
                        }
                        className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black transition hover:bg-amber-400"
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

export default CompanyDashboard;
