// SITEVISION SUPPLIER DASHBOARD - 50/50 PAYMENT + PROJECT DELIVERY NOTIFICATIONS 2026-08-19
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  PackageCheck,
  RefreshCcw,
  Send,
  Truck,
  XCircle,
} from "lucide-react";
import { supplierAPI } from "../services/api";

const getArrayData = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const formatCurrency = (value) =>
  `LKR ${Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const parseStages = (value) => {
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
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
    quantity: Number(item.quantity || 0),
    unit: item.unit || "",
    description: item.description || "",
  }));
};

const normalizeQuoteItems = (items = []) => {
  if (!Array.isArray(items)) return [];

  return items.map((item) => ({
    id: item.id,
    quoteId: item.quoteId || item.quote_id,
    stageMaterialId: item.stageMaterialId || item.stage_material_id,
    stageOrder: Number(item.stageOrder || item.stage_order || 0),
    stageName: item.stageName || item.stage_name || "",
    itemName:
      item.itemName || item.item_name || item.item_name_snapshot || "Material",
    quantity: Number(item.quantity || item.requested_quantity || 0),
    unit: item.unit || "",
    unitPrice: Number(item.unitPrice || item.unit_price || 0),
    lineTotal: Number(item.lineTotal || item.line_total || 0),
    supplierNote: item.supplierNote || item.supplier_note || "",
  }));
};

const normalizeQuoteRequest = (request) => ({
  id: request.id,
  projectRequestId: request.projectRequestId || request.project_request_id,
  companyId: request.companyId || request.company_id,
  supplierId: request.supplierId || request.supplier_id,
  siteVisitAssignmentId:
    request.siteVisitAssignmentId || request.site_visit_assignment_id,

  title: request.title || "Project Material Quotation",
  projectLocation:
    request.projectLocation || request.project_location || "Not specified",
  projectType: request.projectType || request.project_type || "Not specified",
  siteSize: request.siteSize || request.site_size || "Not specified",
  numberOfFloors:
    request.numberOfFloors || request.number_of_floors || "Not specified",

  supervisorReport: request.supervisorReport || request.supervisor_report || "",
  suggestedProjectStages: parseStages(
    request.suggestedProjectStages || request.suggested_project_stages,
  ),

  message: request.message || "",
  status: request.status || "pending",
  requestedAt: request.requestedAt || request.requested_at || "",

  companyName:
    request.companyName ||
    request.company_name ||
    request.companyOwnerName ||
    request.company_owner_name ||
    "Construction Company",
  companyEmail: request.companyEmail || request.company_email || "",
  companyPhone: request.companyPhone || request.company_phone || "",

  quoteId: request.quoteId || request.quote_id || null,
  quoteStatus: request.quoteStatus || request.quote_status || "",
  totalAmount: Number(request.totalAmount || request.total_amount || 0),
  availabilityNote: request.availabilityNote || request.availability_note || "",
  deliveryTime: request.deliveryTime || request.delivery_time || "",
  supplierNote: request.supplierNote || request.supplier_note || "",
  companyResponseNote:
    request.companyResponseNote || request.company_response_note || "",

  stageMaterials: normalizeStageMaterials(
    request.stageMaterials || request.stage_materials || [],
  ),
  quoteItems: normalizeQuoteItems(
    request.quoteItems || request.quote_items || [],
  ),
  raw: request,
});

const isPriceableMaterial = (material) => {
  const itemName = String(material.itemName || "").toLowerCase();

  return (
    !material.noMaterialRequired &&
    itemName !== "none" &&
    Number(material.quantity || 0) > 0
  );
};

const groupMaterialsByStage = (materials = []) => {
  return materials.reduce((acc, material) => {
    const key = `${material.stageOrder}-${material.stageName}`;

    if (!acc[key]) {
      acc[key] = {
        stageOrder: material.stageOrder,
        stageName: material.stageName,
        items: [],
      };
    }

    acc[key].items.push(material);
    return acc;
  }, {});
};

const getDefaultItemDetails = (material, oldQuoteItem) => ({
  unitPrice: oldQuoteItem?.unitPrice || "",
  itemNote: oldQuoteItem?.supplierNote || "",
});

const getChargeableQuantity = (material) => toNumber(material.quantity);

const normalizeFinalOrderItem = (item = {}) => ({
  id: Number(item.id || 0),
  orderId: Number(item.orderId || item.order_id || 0),
  reportItemId: Number(item.reportItemId || item.report_item_id || 0),
  quoteItemId: Number(item.quoteItemId || item.quote_item_id || 0),
  stageMaterialId: Number(item.stageMaterialId || item.stage_material_id || 0),
  stageOrder: Number(item.stageOrder || item.stage_order || 0),
  stageName: item.stageName || item.stage_name || "",
  itemName:
    item.itemName || item.item_name || item.item_name_snapshot || "Material",
  orderedNowQuantity: Number(
    item.orderedNowQuantity || item.ordered_now_quantity || 0,
  ),
  orderedLaterQuantity: Number(
    item.orderedLaterQuantity || item.ordered_later_quantity || 0,
  ),
  unit: item.unit || "",
  unitPrice: Number(item.unitPrice || item.unit_price || 0),
  lineTotal: Number(item.lineTotal || item.line_total || 0),
  deliveryDate: item.deliveryDate || item.delivery_date || "",
  laterDeliveryDate: item.laterDeliveryDate || item.later_delivery_date || "",
  deliveryNote: item.deliveryNote || item.delivery_note || "",
  companyMainDeliveryDate:
    item.companyMainDeliveryDate || item.company_main_delivery_date || "",
  companyLaterDeliveryDate:
    item.companyLaterDeliveryDate || item.company_later_delivery_date || "",
  supervisorConfirmationStatus: String(
    item.supervisorConfirmationStatus ||
      item.supervisor_confirmation_status ||
      (String(item.status || "").toLowerCase() === "delivered"
        ? "pending_confirmation"
        : "waiting_for_delivery"),
  )
    .trim()
    .toLowerCase(),
  supervisorConfirmedQuantity:
    item.supervisorConfirmedQuantity ??
    item.supervisor_confirmed_quantity ??
    null,
  supervisorConfirmationNote:
    item.supervisorConfirmationNote || item.supervisor_confirmation_note || "",
  supervisorIssueNote:
    item.supervisorIssueNote || item.supervisor_issue_note || "",
  supervisorConfirmedAt:
    item.supervisorConfirmedAt || item.supervisor_confirmed_at || "",
  status: String(item.status || "pending")
    .trim()
    .toLowerCase(),
});


const normalizeFinalOrder = (order = {}) => ({
  id: Number(order.id || 0),
  clientMaterialReportId: Number(
    order.clientMaterialReportId || order.client_material_report_id || 0,
  ),
  projectRequestId: Number(
    order.projectRequestId || order.project_request_id || 0,
  ),
  companyId: Number(order.companyId || order.company_id || 0),
  supplierId: Number(order.supplierId || order.supplier_id || 0),
  status: String(order.status || "sent")
    .trim()
    .toLowerCase(),
  companyNote: order.companyNote || order.company_note || "",
  supplierNote: order.supplierNote || order.supplier_note || "",
  supplyMode: order.supplyMode || order.supply_mode || "all_at_once",
  transportResponsibility:
    order.transportResponsibility ||
    order.transport_responsibility ||
    "supplier",
  supplierPaymentTerms:
    order.supplierPaymentTerms || order.supplier_payment_terms || "full_now",
  fundingSource: order.fundingSource || order.funding_source || "client_funds",
  orderTotal: Number(order.orderTotal || order.order_total || 0),
  clientFundedAmount: Number(
    order.clientFundedAmount || order.client_funded_amount || 0,
  ),
  companyAdvanceAmount: Number(
    order.companyAdvanceAmount || order.company_advance_amount || 0,
  ),
  supplierPaidAmount: Number(
    order.supplierPaidAmount || order.supplier_paid_amount || 0,
  ),
  supplierPendingAmount: Number(
    order.supplierPendingAmount || order.supplier_pending_amount || 0,
  ),
  paymentStatus:
    order.paymentStatus ||
    order.payment_status ||
    (Number(order.supplierPendingAmount || order.supplier_pending_amount || 0) <=
    0.01
      ? "fully_paid"
      : Number(order.supplierPaidAmount || order.supplier_paid_amount || 0) > 0
        ? "advance_paid"
        : "unpaid"),
  advancePaid:
    Boolean(order.advancePaid) ||
    Boolean(order.advance_paid) ||
    Number(order.supplierPaidAmount || order.supplier_paid_amount || 0) >=
      Number(order.orderTotal || order.order_total || 0) * 0.5 - 0.01,
  payments: Array.isArray(order.payments) ? order.payments : [],
  advancePaidAt: order.advancePaidAt || order.advance_paid_at || "",
  fullyPaidAt: order.fullyPaidAt || order.fully_paid_at || "",
  deliveryAddress:
    order.deliveryAddress || order.delivery_address || "Not provided",
  siteContactName: order.siteContactName || order.site_contact_name || "",
  siteContactPhone: order.siteContactPhone || order.site_contact_phone || "",
  preferredDeliveryDate:
    order.preferredDeliveryDate || order.preferred_delivery_date || "",
  transportCharge: Number(order.transportCharge || order.transport_charge || 0),
  transportContactName:
    order.transportContactName || order.transport_contact_name || "",
  transportContactPhone:
    order.transportContactPhone || order.transport_contact_phone || "",
  transportNote: order.transportNote || order.transport_note || "",
  procurementApprovalStatus:
    order.procurementApprovalStatus ||
    order.procurement_approval_status ||
    "approved",
  approvedAt: order.approvedAt || order.approved_at || "",
  sentAt: order.sentAt || order.sent_at || "",
  confirmedAt: order.confirmedAt || order.confirmed_at || "",
  projectTitle:
    order.projectTitle || order.project_title || "Construction Project",
  companyName:
    order.companyName ||
    order.company_name ||
    order.companyOwnerName ||
    order.company_owner_name ||
    "Construction Company",
  companyOwnerName: order.companyOwnerName || order.company_owner_name || "",
  companyEmail: order.companyEmail || order.company_email || "",
  reportTitle:
    order.reportTitle || order.report_title || "Accepted Material Quotation",
  items: Array.isArray(order.items)
    ? order.items.map(normalizeFinalOrderItem)
    : [],
});

const toDateInputValue = (value) => {
  if (!value) return "";

  const text = String(value).trim();

  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    const datePart = text.match(/^(\d{4}-\d{2}-\d{2})/);
    return datePart ? datePart[1] : "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getLatestDateValue = (...values) => {
  return values.map(toDateInputValue).filter(Boolean).sort().at(-1) || "";
};

const formatDate = (value) => {
  const dateOnly = toDateInputValue(value);

  if (!dateOnly) return "Not arranged";

  const [year, month, day] = dateOnly.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getItemStatusLabel = (status) => {
  const cleanStatus = String(status || "pending")
    .trim()
    .toLowerCase();

  const labels = {
    pending: "Pending",
    confirmed: "Materials Confirmed",
    delivering: "Out for Delivery",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return labels[cleanStatus] || cleanStatus.replaceAll("_", " ");
};

const getSupervisorStatusLabel = (status) => {
  const cleanStatus = String(status || "waiting_for_delivery")
    .trim()
    .toLowerCase();

  const labels = {
    waiting_for_delivery: "Waiting for supplier delivery",
    pending_confirmation: "Waiting for supervisor confirmation",
    confirmed: "Received and verified",
    issue_reported: "Delivery issue reported",
  };

  return labels[cleanStatus] || cleanStatus.replaceAll("_", " ");
};

const getOrderDeliveryCounts = (order) => {
  const items = Array.isArray(order?.items) ? order.items : [];

  return items.reduce(
    (counts, item) => {
      const status = String(item.status || "pending").toLowerCase();
      const supervisorStatus = String(
        item.supervisorConfirmationStatus || "waiting_for_delivery",
      ).toLowerCase();

      counts.total += 1;
      counts[status] = (counts[status] || 0) + 1;

      if (supervisorStatus === "pending_confirmation") {
        counts.awaitingSupervisor += 1;
      }

      if (supervisorStatus === "confirmed") {
        counts.supervisorConfirmed += 1;
      }

      if (supervisorStatus === "issue_reported") {
        counts.issues += 1;
      }

      return counts;
    },
    {
      total: 0,
      pending: 0,
      confirmed: 0,
      delivering: 0,
      delivered: 0,
      cancelled: 0,
      awaitingSupervisor: 0,
      supervisorConfirmed: 0,
      issues: 0,
    },
  );
};

const buildDeliveryForm = (order, item) => ({
  deliveryDate:
    toDateInputValue(item.deliveryDate) ||
    toDateInputValue(order?.preferredDeliveryDate) ||
    "",
  deliveryNote: item.deliveryNote || "",
  status: item.status || "pending",
});

const getOrderStatusLabel = (status) => {
  const cleanStatus = String(status || "sent").toLowerCase();

  if (cleanStatus === "sent") return "New Order";
  if (cleanStatus === "confirmed") return "Confirmed";
  if (cleanStatus === "delivering") return "Delivering";
  if (cleanStatus === "completed") return "Completed";
  if (cleanStatus === "cancelled") return "Cancelled";

  return cleanStatus.replaceAll("_", " ");
};

const getStatusBadgeClass = (status) => {
  const cleanStatus = String(status || "").toLowerCase();

  if (["completed", "delivered"].includes(cleanStatus)) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  }

  if (["confirmed", "delivering"].includes(cleanStatus)) {
    return "border-blue-500/30 bg-blue-500/10 text-blue-300";
  }

  if (cleanStatus === "cancelled") {
    return "border-red-500/30 bg-red-500/10 text-red-300";
  }

  return "border-amber-500/30 bg-amber-500/10 text-amber-300";
};

function SupplierDashboard() {
  const [activeModule, setActiveModule] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [dashboard, setDashboard] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    quotedRequests: 0,
    totalQuotes: 0,
    totalQuotedAmount: 0,
  });

  const [quoteRequests, setQuoteRequests] = useState([]);
  const [quoteForms, setQuoteForms] = useState({});
  const [finalOrders, setFinalOrders] = useState([]);
  const [materialReports, setMaterialReports] = useState([]);
  const [materialShortages, setMaterialShortages] = useState([]);
  const [selectedMaterialReport, setSelectedMaterialReport] = useState(null);
  const [deliveryForms, setDeliveryForms] = useState({});
  const [dirtyDeliveryItems, setDirtyDeliveryItems] = useState({});
  const [savingItemId, setSavingItemId] = useState(null);
  const dirtyDeliveryItemsRef = useRef(new Set());
  const savingItemIdRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });
  const [selectedDecisionQuote, setSelectedDecisionQuote] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const loadNotifications = async () => {
    try {
      if (typeof supplierAPI.getUserNotifications !== "function") {
        setNotifications([]);
        return;
      }
      const response = await supplierAPI.getUserNotifications();
      setNotifications(getArrayData(response));
    } catch {
      // Keep the last successful notification list.
    }
  };

  const loadDashboard = async () => {
    try {
      setIsLoading(true);
      setStatusMessage({ type: "", text: "" });

      const [
        dashboardResponse,
        requestsResponse,
        ordersResponse,
        reportsResponse,
        shortagesResponse,
      ] = await Promise.all([
        supplierAPI.getSupplierDashboard(),
        supplierAPI.getSupplierQuoteRequests(),
        supplierAPI.getSupplierFinalOrders(),
        typeof supplierAPI.getSupplierMaterialReports === "function"
          ? supplierAPI.getSupplierMaterialReports()
          : Promise.resolve({ data: [] }),
        typeof supplierAPI.getSupplierMaterialShortages === "function"
          ? supplierAPI.getSupplierMaterialShortages()
          : Promise.resolve({ data: [] }),
      ]);

      setDashboard(dashboardResponse?.data || dashboardResponse || {});

      const normalizedRequests = getArrayData(requestsResponse).map(
        normalizeQuoteRequest,
      );

      setQuoteRequests(normalizedRequests);

      const normalizedOrders =
        getArrayData(ordersResponse).map(normalizeFinalOrder);

      setFinalOrders(normalizedOrders);
      setMaterialReports(
        getArrayData(reportsResponse).map((report) => ({
          ...report,
          id: report.id || report.reportId || report.report_id,
          projectRequestId:
            report.projectRequestId || report.project_request_id || null,
          projectTitle:
            report.projectTitle ||
            report.project_title ||
            report.title ||
            "Project",
          companyName:
            report.companyName || report.company_name || "Construction Company",
          clientName: report.clientName || report.client_name || "Client",
          materialSubtotal: Number(
            report.materialSubtotal || report.material_subtotal || 0,
          ),
          supplierMaterialTotal: Number(
            report.supplierMaterialTotal || report.supplier_material_total || 0,
          ),
          additionalChargesTotal: Number(
            report.additionalChargesTotal ||
              report.additional_charges_total ||
              0,
          ),
          totalAmount: Number(report.totalAmount || report.total_amount || 0),
          items: Array.isArray(report.items) ? report.items : [],
        })),
      );
      setMaterialShortages(getArrayData(shortagesResponse));

      const nextDeliveryForms = {};

      normalizedOrders.forEach((order) => {
        order.items.forEach((item) => {
          nextDeliveryForms[item.id] = buildDeliveryForm(order, item);
        });
      });

      dirtyDeliveryItemsRef.current.clear();
      setDirtyDeliveryItems({});
      setDeliveryForms(nextDeliveryForms);

      setQuoteForms((prev) => {
        const next = { ...prev };

        normalizedRequests.forEach((request) => {
          if (next[request.id]) return;

          const itemDetails = {};

          request.stageMaterials
            .filter(isPriceableMaterial)
            .forEach((material) => {
              const oldQuoteItem = request.quoteItems.find(
                (item) => String(item.stageMaterialId) === String(material.id),
              );

              itemDetails[material.id] = getDefaultItemDetails(
                material,
                oldQuoteItem,
              );
            });

          next[request.id] = {
            itemDetails,
            availabilityNote: request.availabilityNote || "",
            deliveryTime: request.deliveryTime || "",
            supplierNote: request.supplierNote || "",
          };
        });

        return next;
      });
    } catch (error) {
      setQuoteRequests([]);
      setFinalOrders([]);
      setMaterialReports([]);
      setMaterialShortages([]);
      setStatusMessage({
        type: "error",
        text:
          error.message ||
          "Failed to load supplier dashboard. Please check backend.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshFinalOrdersLive = async (forceItemIds = []) => {
    try {
      const response = await supplierAPI.getSupplierFinalOrders();
      const normalizedOrders = getArrayData(response).map(normalizeFinalOrder);
      const forcedIds = new Set(forceItemIds.map(Number));

      setFinalOrders(normalizedOrders);
      setDeliveryForms((previous) => {
        const next = { ...previous };

        normalizedOrders.forEach((order) => {
          order.items.forEach((item) => {
            const itemId = Number(item.id);
            const isDirty = dirtyDeliveryItemsRef.current.has(itemId);
            const isSaving = Number(savingItemIdRef.current) === itemId;

            if (forcedIds.has(itemId) || (!isDirty && !isSaving)) {
              next[itemId] = buildDeliveryForm(order, item);
            }
          });
        });

        return next;
      });
    } catch {
      // Keep the last successful data during a temporary API failure.
    }
  };

  const refreshSupplierShortages = async () => {
    try {
      if (typeof supplierAPI.getSupplierMaterialShortages !== "function") return;
      const response = await supplierAPI.getSupplierMaterialShortages();
      setMaterialShortages(getArrayData(response));
    } catch {
      // Keep the last successful shortage list.
    }
  };

  useEffect(() => {
    loadDashboard();
    loadNotifications();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      refreshFinalOrdersLive();
      refreshSupplierShortages();
      loadNotifications();
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !Boolean(item.isRead ?? item.is_read)),
    [notifications],
  );

  const openNotifications = async () => {
    setShowNotifications(true);

    if (
      unreadNotifications.length > 0 &&
      typeof supplierAPI.markAllNotificationsRead === "function"
    ) {
      try {
        await supplierAPI.markAllNotificationsRead();
        setNotifications((current) =>
          current.map((item) => ({ ...item, isRead: true })),
        );
      } catch {
        // Notification read state is non-blocking.
      }
    }
  };

  const pendingRequests = useMemo(
    () =>
      quoteRequests.filter(
        (request) =>
          String(request.status).toLowerCase() === "pending" &&
          !request.quoteId,
      ),
    [quoteRequests],
  );

  const submittedQuotes = useMemo(
    () =>
      quoteRequests.filter((request) => {
        const quoteStatus = String(request.quoteStatus || "").toLowerCase();
        return (
          request.quoteId && !["accepted", "rejected"].includes(quoteStatus)
        );
      }),
    [quoteRequests],
  );

  const acceptedQuotes = useMemo(
    () =>
      quoteRequests.filter(
        (request) =>
          String(request.quoteStatus || "").toLowerCase() === "accepted",
      ),
    [quoteRequests],
  );

  const rejectedQuotes = useMemo(
    () =>
      quoteRequests.filter(
        (request) =>
          String(request.quoteStatus || "").toLowerCase() === "rejected",
      ),
    [quoteRequests],
  );

  const updateItemDetails = (requestId, material, changes) => {
    setQuoteForms((prev) => {
      const currentRequest = prev[requestId] || {};
      const currentDetails =
        currentRequest.itemDetails?.[material.id] ||
        getDefaultItemDetails(material, null);

      return {
        ...prev,
        [requestId]: {
          ...currentRequest,
          itemDetails: {
            ...(currentRequest.itemDetails || {}),
            [material.id]: {
              ...currentDetails,
              ...changes,
            },
          },
        },
      };
    });
  };

  const updateFormField = (requestId, field, value) => {
    setQuoteForms((prev) => ({
      ...prev,
      [requestId]: {
        ...(prev[requestId] || {}),
        [field]: value,
      },
    }));
  };

  const getMaterialDetails = (request, material) => {
    const oldQuoteItem = request.quoteItems.find(
      (item) => String(item.stageMaterialId) === String(material.id),
    );

    return (
      quoteForms[request.id]?.itemDetails?.[material.id] ||
      getDefaultItemDetails(material, oldQuoteItem)
    );
  };

  const getMaterialLineTotal = (request, material) => {
    const details = getMaterialDetails(request, material);
    const requiredQty = getChargeableQuantity(material);

    return requiredQty * toNumber(details.unitPrice);
  };

  const getRequestTotal = (request) => {
    return request.stageMaterials
      .filter(isPriceableMaterial)
      .reduce(
        (total, material) => total + getMaterialLineTotal(request, material),
        0,
      );
  };

  const validateQuoteForm = (request) => {
    const priceableMaterials =
      request.stageMaterials.filter(isPriceableMaterial);

    if (priceableMaterials.length === 0) {
      return "No priceable material items found for this request.";
    }

    for (const material of priceableMaterials) {
      const details = getMaterialDetails(request, material);

      if (toNumber(details.unitPrice) <= 0) {
        return `Please enter unit price for ${material.itemName}.`;
      }
    }

    return "";
  };

  const submitQuote = async (request) => {
    try {
      const validationError = validateQuoteForm(request);

      if (validationError) {
        setStatusMessage({ type: "error", text: validationError });
        return;
      }

      const form = quoteForms[request.id] || {};
      const priceableMaterials =
        request.stageMaterials.filter(isPriceableMaterial);

      await supplierAPI.submitSupplierQuote(request.id, {
        quoteItems: priceableMaterials.map((material) => {
          const details = getMaterialDetails(request, material);
          const requiredQty = Number(material.quantity || 0);
          const unitPrice = Number(details.unitPrice || 0);

          return {
            stageMaterialId: material.id,
            requiredQuantity: requiredQty,
            quotedQuantity: requiredQty,
            chargeableQuantity: requiredQty,
            unitPrice,
            lineTotal: requiredQty * unitPrice,
            supplierNote: String(details.itemNote || "").trim(),
            // Compatibility defaults for the existing backend/database.
            // These can be removed after the controller/schema cleanup.
            availabilityStatus: "full",
            availableNowQuantity: requiredQty,
            deliverLaterQuantity: 0,
            laterDate: null,
          };
        }),
        availabilityNote: "",
        deliveryTime: form.deliveryTime || "",
        supplierNote: form.supplierNote || "",
      });

      setStatusMessage({
        type: "success",
        text: "Item-wise supplier quotation submitted successfully.",
      });

      await loadDashboard();
    } catch (error) {
      setStatusMessage({
        type: "error",
        text:
          error.message || "Failed to submit supplier quotation.",
      });
    }
  };

  const openFinalOrders = useMemo(
    () =>
      finalOrders.filter(
        (order) =>
          !["completed", "cancelled"].includes(
            String(order.status || "").toLowerCase(),
          ),
      ),
    [finalOrders],
  );

  const updateDeliveryForm = (orderItemId, field, value) => {
    const itemId = Number(orderItemId);

    dirtyDeliveryItemsRef.current.add(itemId);
    setDirtyDeliveryItems((previous) => ({
      ...previous,
      [itemId]: true,
    }));

    setDeliveryForms((previous) => ({
      ...previous,
      [itemId]: {
        ...(previous[itemId] || {}),
        [field]: value,
      },
    }));
  };

  const saveDeliveryArrangement = async (order, item, forcedStatus = null) => {
    const form = deliveryForms[item.id] || buildDeliveryForm(order, item);
    const cleanStatus = String(forcedStatus || form.status || "pending")
      .trim()
      .toLowerCase();
    const cleanDeliveryDate = toDateInputValue(form.deliveryDate);
    const minimumDeliveryDate = toDateInputValue(order?.preferredDeliveryDate);

    if (
      ![
        "pending",
        "confirmed",
        "delivering",
        "delivered",
        "cancelled",
      ].includes(cleanStatus)
    ) {
      setStatusMessage({
        type: "error",
        text: `Select a valid delivery status for ${item.itemName}.`,
      });
      return;
    }

    if (
      !["pending", "cancelled"].includes(cleanStatus) &&
      !cleanDeliveryDate
    ) {
      setStatusMessage({
        type: "error",
        text: `Select the delivery date for ${item.itemName}.`,
      });
      return;
    }

    if (
      cleanDeliveryDate &&
      minimumDeliveryDate &&
      cleanDeliveryDate < minimumDeliveryDate
    ) {
      setStatusMessage({
        type: "error",
        text: `${item.itemName} cannot be arranged before the company date (${formatDate(
          minimumDeliveryDate,
        )}).`,
      });
      return;
    }

    const itemId = Number(item.id);

    try {
      setSavingItemId(itemId);
      savingItemIdRef.current = itemId;
      setStatusMessage({ type: "", text: "" });

      const response = await supplierAPI.updateSupplierFinalOrderItemDelivery(
        itemId,
        {
          deliveryDate: cleanDeliveryDate || null,
          laterDeliveryDate: null,
          deliveryNote: String(form.deliveryNote || "").trim() || null,
          status: cleanStatus,
        },
      );

      const saved = response?.data || {};

      setFinalOrders((previous) =>
        previous.map((currentOrder) => {
          if (Number(currentOrder.id) !== Number(order.id)) {
            return currentOrder;
          }

          return {
            ...currentOrder,
            status: saved.orderStatus || currentOrder.status,
            items: currentOrder.items.map((currentItem) =>
              Number(currentItem.id) === itemId
                ? {
                    ...currentItem,
                    status: saved.itemStatus || cleanStatus,
                    deliveryDate:
                      saved.deliveryDate || cleanDeliveryDate || "",
                    laterDeliveryDate: "",
                    deliveryNote: String(form.deliveryNote || "").trim(),
                    supervisorConfirmationStatus:
                      saved.supervisorConfirmationStatus ||
                      (cleanStatus === "delivered"
                        ? "pending_confirmation"
                        : "waiting_for_delivery"),
                  }
                : currentItem,
            ),
          };
        }),
      );

      dirtyDeliveryItemsRef.current.delete(itemId);
      setDirtyDeliveryItems((previous) => {
        const next = { ...previous };
        delete next[itemId];
        return next;
      });

      setDeliveryForms((previous) => ({
        ...previous,
        [itemId]: {
          deliveryDate: saved.deliveryDate || cleanDeliveryDate || "",
          deliveryNote: String(form.deliveryNote || "").trim(),
          status: saved.itemStatus || cleanStatus,
        },
      }));

      await refreshFinalOrdersLive([itemId]);

      setStatusMessage({
        type: "success",
        text: `${item.itemName} is now saved as “${getItemStatusLabel(
          saved.itemStatus || cleanStatus,
        )}”.`,
      });
    } catch (error) {
      setStatusMessage({
        type: "error",
        text:
          error.message ||
          `Failed to save the delivery status for ${item.itemName}.`,
      });
    } finally {
      setSavingItemId(null);
      savingItemIdRef.current = null;
    }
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

  const summaryItems = [
    [
      "Total Requests",
      quoteRequests.length || dashboard.totalRequests || 0,
      ClipboardList,
      "Reports received",
    ],
    [
      "Pending",
      pendingRequests.length || dashboard.pendingRequests || 0,
      Clock,
      "Waiting for quote",
    ],
    [
      "Submitted",
      submittedQuotes.length || dashboard.quotedRequests || 0,
      CheckCircle2,
      "Submitted quotations",
    ],
    ["Accepted", acceptedQuotes.length, PackageCheck, "Accepted by company"],
    [
      "Final Orders",
      finalOrders.length || dashboard.totalFinalOrders || 0,
      Truck,
      "Orders sent by companies",
    ],
    [
      "To Arrange",
      openFinalOrders.length || dashboard.pendingFinalOrders || 0,
      AlertTriangle,
      "Delivery work pending",
    ],
    [
      "Quoted Value",
      formatCurrency(dashboard.totalQuotedAmount || 0),
      Truck,
      "Total quoted amount",
    ],
  ];

  const moduleTitle = {
    dashboard: "Dashboard Overview",
    quotes: "Quotation Requests",
    decisions: "Quote Decisions",
    reports: "Final Material Reports",
    orders: "Final Orders & Delivery Arrangement",
    issues: "Support & Issues",  
  }[activeModule];

  const moduleDescription = {
    dashboard:
      "Review quotation requests, final purchase orders, payments, and delivery work.",
    quotes:
      "Review new quotation requests and keep submitted quotations together on one page.",
    decisions:
      "Review quotations accepted or rejected by construction companies in one place.",
    reports:
      "Final material reports sent by construction companies. Only the material allocations assigned to your supplier account are shown.",
    orders:
      "View final accepted quantities, payment details, and arrange delivery for each material item.",
    issues:
      "Report system, delivery verification, or payment sync issues directly to the Administrator.",  
  }[activeModule];

  const renderQuoteCards = (requests, readOnly) => {
    if (requests.length === 0) {
      return (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-sm text-slate-400">
          No records found for this section.
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {requests.map((request) => (
          <SupplierQuoteRequestCard
            key={request.id}
            request={request}
            form={quoteForms[request.id] || {}}
            getMaterialDetails={getMaterialDetails}
            updateItemDetails={updateItemDetails}
            updateFormField={updateFormField}
            getMaterialLineTotal={getMaterialLineTotal}
            total={getRequestTotal(request)}
            submitQuote={submitQuote}
            readOnly={readOnly}
          />
        ))}
      </div>
    );
  };

  const getSavedQuoteTotal = (request) => {
    const savedTotal = Number(request?.totalAmount || 0);
    if (savedTotal > 0) return savedTotal;

    return (request?.quoteItems || []).reduce(
      (sum, item) => sum + Number(item.lineTotal || 0),
      0,
    );
  };

  const groupDecisionQuotesByProject = (requests) => {
    const groups = new Map();

    requests.forEach((request) => {
      const key = String(request.projectRequestId || request.id);
      const current = groups.get(key) || [];
      current.push(request);
      groups.set(key, current);
    });

    return Array.from(groups.entries()).map(([projectKey, records]) => ({
      projectKey,
      records,
      request: records[records.length - 1],
    }));
  };

  const renderDecisionProjectCards = (requests, decision) => {
    if (requests.length === 0) {
      return (
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 text-sm text-slate-400">
          No {decision === "accepted" ? "accepted" : "rejected"} project
          quotations found.
        </div>
      );
    }

    const groups = groupDecisionQuotesByProject(requests);
    const isAcceptedDecision = decision === "accepted";

    return (
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map(({ projectKey, records, request }) => {
          const materialCount =
            request.stageMaterials.filter(isPriceableMaterial).length;
          const total = getSavedQuoteTotal(request);

          return (
            <button
              key={`${decision}-${projectKey}`}
              type="button"
              onClick={() => setSelectedDecisionQuote({ request, decision })}
              className={`group rounded-3xl border p-5 text-left shadow-xl shadow-black/20 transition hover:-translate-y-1 ${
                isAcceptedDecision
                  ? "border-emerald-500/25 bg-emerald-500/[0.04] hover:border-emerald-400/60"
                  : "border-red-500/25 bg-red-500/[0.04] hover:border-red-400/60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p
                    className={`text-xs font-extrabold uppercase tracking-[0.22em] ${
                      isAcceptedDecision ? "text-emerald-400" : "text-red-400"
                    }`}
                  >
                    Project #{request.projectRequestId || request.id}
                  </p>
                  <h3 className="mt-2 text-xl font-black text-white">
                    {request.title}
                  </h3>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.15em] ${
                    isAcceptedDecision
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-red-500/30 bg-red-500/10 text-red-300"
                  }`}
                >
                  {decision}
                </span>
              </div>

              <div className="mt-4 grid gap-2 text-sm text-slate-400 sm:grid-cols-2">
                <p>
                  Company:{" "}
                  <span className="font-bold text-slate-200">
                    {request.companyName}
                  </span>
                </p>
                <p>
                  Location:{" "}
                  <span className="font-bold text-slate-200">
                    {request.projectLocation}
                  </span>
                </p>
                <p>
                  Project Type:{" "}
                  <span className="font-bold text-slate-200">
                    {request.projectType}
                  </span>
                </p>
                <p>
                  Materials:{" "}
                  <span className="font-bold text-slate-200">
                    {materialCount}
                  </span>
                </p>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-800 bg-[#070D1C] p-3">
                  <p className="text-xs text-slate-500">Quotation Total</p>
                  <p className="mt-1 font-extrabold text-white">
                    {formatCurrency(total)}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#070D1C] p-3">
                  <p className="text-xs text-slate-500">Quote Records</p>
                  <p className="mt-1 font-extrabold text-white">
                    {records.length}
                  </p>
                </div>
              </div>

              <div
                className={`mt-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-extrabold ${
                  isAcceptedDecision
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/20 bg-red-500/10 text-red-300"
                }`}
              >
                <span>View quotation details</span>
                <span className="transition group-hover:translate-x-1">→</span>
              </div>
            </button>
          );
        })}
      </div>
    );
  };

  const renderContent = () => {
    if (activeModule === "issues") {
      return <SupplierIssuesPanel />;
    }
    if (activeModule === "dashboard") {
      return (
        <DashboardOverview
          summaryItems={summaryItems}
          pendingRequests={pendingRequests}
          submittedQuotes={submittedQuotes}
          acceptedQuotes={acceptedQuotes}
          rejectedQuotes={rejectedQuotes}
          finalOrders={finalOrders}
          openFinalOrders={openFinalOrders}
          setActiveModule={setActiveModule}
        />
      );
    }

    if (activeModule === "quotes") {
      if (isLoading) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
            Loading quotation requests...
          </div>
        );
      }

      return (
        <section className="space-y-8">
          <div className="min-w-0 rounded-[1.5rem] border border-amber-500/20 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-amber-400">
                  New Work
                </p>
                <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
                  Pending Requests
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  New supervisor material reports waiting for your quotation.
                </p>
              </div>
              <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold text-amber-300">
                {pendingRequests.length} Pending
              </span>
            </div>
            {renderQuoteCards(pendingRequests, false)}
          </div>

          <div className="min-w-0 rounded-[1.5rem] border border-blue-500/20 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-blue-400">
                  Sent to Company
                </p>
                <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
                  Submitted Quotes
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Quotations already submitted and waiting for the construction
                  company decision.
                </p>
              </div>
              <span className="w-fit rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-extrabold text-blue-300">
                {submittedQuotes.length} Submitted
              </span>
            </div>
            {renderQuoteCards(submittedQuotes, true)}
          </div>
        </section>
      );
    }

    if (activeModule === "decisions") {
      if (isLoading) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
            Loading quote decisions...
          </div>
        );
      }

      return (
        <section className="space-y-8">
          <div className="min-w-0 rounded-[1.5rem] border border-emerald-500/20 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-emerald-400">
                  Approved by Company
                </p>
                <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
                  Accepted Quotes
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Quotations accepted by construction companies and waiting for
                  the next procurement stage.
                </p>
              </div>
              <span className="w-fit rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-extrabold text-emerald-300">
                {acceptedQuotes.length} Accepted
              </span>
            </div>
            {renderDecisionProjectCards(acceptedQuotes, "accepted")}
          </div>

          <div className="min-w-0 rounded-[1.5rem] border border-red-500/20 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
            <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-red-400">
                  Company Decision
                </p>
                <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
                  Rejected Quotes
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Quotations rejected by construction companies are kept here
                  for reference.
                </p>
              </div>
              <span className="w-fit rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-extrabold text-red-300">
                {rejectedQuotes.length} Rejected
              </span>
            </div>
            {renderDecisionProjectCards(rejectedQuotes, "rejected")}
          </div>
        </section>
      );
    }

    if (activeModule === "reports") {
      if (isLoading) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
            Loading final material reports...
          </div>
        );
      }

      if (materialReports.length === 0) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
            <h3 className="text-xl font-extrabold text-white">No final material reports received</h3>
            <p className="mt-2 text-sm text-slate-400">Reports appear here after the construction company completes the primary/backup supplier allocation and sends the final material report.</p>
          </div>
        );
      }

      const reportGroups = Array.from(
        materialReports.reduce((map, report) => {
          const key = String(report.projectRequestId || report.projectTitle || report.id);
          map.set(key, [...(map.get(key) || []), report]);
          return map;
        }, new Map()),
      ).map(([key, reports]) => ({
        key,
        reports,
        report: reports[reports.length - 1],
      }));

      return (
        <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
          <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">Final Material Reports</h2>
              <p className="mt-1 text-sm text-slate-400">Project-wise final allocations. Click a project card to view all assigned material details.</p>
            </div>
            <button type="button" onClick={loadDashboard} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300 sm:w-auto"><RefreshCcw size={16}/> Refresh Reports</button>
          </div>
          <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {reportGroups.map(({ key, reports, report }) => (
              <button key={key} type="button" onClick={() => setSelectedMaterialReport(report)} className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project #{report.projectRequestId || "-"}</p>
                    <h3 className="mt-2 text-xl font-black text-white">{report.projectTitle}</h3>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-extrabold uppercase text-emerald-300">{report.status || "sent"}</span>
                </div>
                <p className="mt-3 text-sm text-slate-400">Company: {report.companyName}</p>
                <p className="mt-1 text-sm text-slate-400">Client: {report.clientName}</p>
                {reports.length > 1 && <p className="mt-1 text-xs text-slate-500">{reports.length} report revisions stored for this project</p>}
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><p className="text-xs text-slate-500">Your Allocation</p><p className="mt-1 font-extrabold text-white">{formatCurrency(report.supplierMaterialTotal)}</p></div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3"><p className="text-xs text-emerald-300">Items</p><p className="mt-1 font-extrabold text-white">{(report.items || []).length}</p></div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300"><span>View report details</span><span>→</span></div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (activeModule === "orders") {
      if (isLoading) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
            Loading final supplier orders...
          </div>
        );
      }

      if (finalOrders.length === 0 && materialShortages.length === 0) {
        return (
          <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6">
            <h3 className="text-xl font-extrabold text-white">No final orders received</h3>
            <p className="mt-2 text-sm text-slate-400">Final orders appear after procurement approval. Mid-project shortage orders sent by a company will also appear here.</p>
          </div>
        );
      }

      return (
        <div className="space-y-8">
          <SupplierShortageOrdersSection
            shortages={materialShortages}
            refresh={refreshSupplierShortages}
            setStatusMessage={setStatusMessage}
          />
          {finalOrders.length > 0 && (
            <FinalOrdersSection
              orders={finalOrders}
              deliveryForms={deliveryForms}
              dirtyDeliveryItems={dirtyDeliveryItems}
              updateDeliveryForm={updateDeliveryForm}
              saveDeliveryArrangement={saveDeliveryArrangement}
              savingItemId={savingItemId}
              refreshFinalOrders={() => refreshFinalOrdersLive()}
            />
          )}
        </div>
      );
    }

    return (
      <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
        Select a supplier workspace section.
      </div>
    );
  };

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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-black">
                  <Building2 size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-extrabold text-white">Supplier Panel</h2>
                  <p className="text-xs text-slate-400">Hardware Workspace</p>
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
              {[
                ["dashboard", "Dashboard", LayoutDashboard],
                ["quotes", "Requests & Quotes", ClipboardList],
                ["decisions", "Quote Decisions", CheckCircle2],
                ["reports", "Final Material Reports", FileText],
                ["orders", "Final Orders", Truck],
                ["issues", "Support & Issues", AlertCircle],
              ].map(([id, label, Icon]) => (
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
                <p className="text-xs text-slate-500">Logged in supplier</p>
                <h3 className="mt-2 font-extrabold text-white">
                  Hardware Supplier
                </h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Online
                </p>
              </div>
            </div>
          </aside>

          <main className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
            <section className="flex items-center justify-between rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-3 shadow-xl shadow-black/20 xl:hidden">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>

              <div className="min-w-0 flex-1 px-3">
                <p className="truncate text-sm font-extrabold text-white">Supplier Workspace</p>
                <p className="truncate text-xs text-slate-500">{moduleTitle || "Dashboard"}</p>
              </div>

              <button
                type="button"
                onClick={openNotifications}
                className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                aria-label="Open notifications"
              >
                <Bell size={19} />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-black text-white">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>
            </section>

            <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber-400">
                    SiteVision Supplier
                  </p>
                  <h1 className="mt-2 text-4xl font-extrabold text-white">
                    {moduleTitle}
                  </h1>
                  <p className="mt-2 text-slate-400">{moduleDescription}</p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={openNotifications}
                    className="relative flex items-center gap-2 rounded-2xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                    aria-label="Open supplier notifications"
                  >
                    <Bell size={18} />
                    Notifications
                    {unreadNotifications.length > 0 && (
                      <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-black text-white">
                        {unreadNotifications.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      loadDashboard();
                      loadNotifications();
                    }}
                    className="flex items-center gap-2 rounded-2xl border border-slate-700 px-5 py-3 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                  >
                    <RefreshCcw size={17} /> Refresh
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm font-bold text-red-300 transition hover:bg-red-500 hover:text-white"
                  >
                    <LogOut size={17} /> Logout
                  </button>
                </div>
              </div>
            </section>

            {statusMessage.text && (
              <div
                className={`rounded-2xl border p-4 text-sm font-bold ${
                  statusMessage.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-300"
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            {renderContent()}
          </main>
        </div>
      </div>

      {showNotifications && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowNotifications(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                  Supplier Alerts
                </p>
                <h2 className="mt-1 text-2xl font-black text-white">
                  Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNotifications(false)}
                className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto p-5">
              {notifications.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-sm text-slate-400">
                  No supplier notifications yet.
                </div>
              ) : (
                notifications.map((notification) => (
                  <button
                    key={notification.id}
                    type="button"
                    onClick={() => {
                      if (notification.orderId || notification.order_id) {
                        setActiveModule("orders");
                        setShowNotifications(false);
                      }
                    }}
                    className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left transition hover:border-amber-500/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-extrabold text-white">
                          {notification.title || "SiteVision Update"}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-300">
                          {notification.message}
                        </p>
                        {(notification.projectTitle ||
                          notification.project_title) && (
                          <p className="mt-2 text-xs font-bold text-amber-300">
                            Project:{" "}
                            {notification.projectTitle ||
                              notification.project_title}
                          </p>
                        )}
                      </div>
                      {!Boolean(
                        notification.isRead ?? notification.is_read,
                      ) && (
                        <span className="rounded-full bg-red-500 px-2 py-1 text-[10px] font-black text-white">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {notification.createdAt || notification.created_at
                        ? new Date(
                            notification.createdAt ||
                              notification.created_at,
                          ).toLocaleString()
                        : ""}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {selectedDecisionQuote && (
        <QuoteDecisionDetailsModal
          request={selectedDecisionQuote.request}
          decision={selectedDecisionQuote.decision}
          form={quoteForms[selectedDecisionQuote.request.id] || {}}
          getMaterialDetails={getMaterialDetails}
          updateItemDetails={updateItemDetails}
          updateFormField={updateFormField}
          getMaterialLineTotal={getMaterialLineTotal}
          total={getSavedQuoteTotal(selectedDecisionQuote.request)}
          submitQuote={submitQuote}
          onClose={() => setSelectedDecisionQuote(null)}
        />
      )}

      {selectedMaterialReport && (
        <SupplierMaterialReportModal
          report={selectedMaterialReport}
          onClose={() => setSelectedMaterialReport(null)}
        />
      )}
    </main>
  );
}

function QuoteDecisionDetailsModal({
  request,
  decision,
  form,
  getMaterialDetails,
  updateItemDetails,
  updateFormField,
  getMaterialLineTotal,
  total,
  submitQuote,
  onClose,
}) {
  const isAccepted = decision === "accepted";

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl shadow-black/60">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-800 bg-slate-950 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p
              className={`text-xs font-extrabold uppercase tracking-[0.25em] ${
                isAccepted ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {isAccepted
                ? "Accepted Project Quotation"
                : "Rejected Project Quotation"}
            </p>
            <h2 className="mt-1 text-2xl font-black text-white">
              {request.title} · Project #
              {request.projectRequestId || request.id}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Company: {request.companyName} · Quotation Total:{" "}
              {formatCurrency(total)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex w-fit items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm font-extrabold text-slate-300 transition hover:border-red-500 hover:text-red-300"
          >
            <XCircle size={17} /> Close
          </button>
        </div>

        <div className="overflow-y-auto p-3 sm:p-5">
          <SupplierQuoteRequestCard
            request={request}
            form={form}
            getMaterialDetails={getMaterialDetails}
            updateItemDetails={updateItemDetails}
            updateFormField={updateFormField}
            getMaterialLineTotal={getMaterialLineTotal}
            total={total}
            submitQuote={submitQuote}
            readOnly
          />
        </div>
      </div>
    </div>
  );
}

function SupplierMaterialReportModal({ report, onClose }) {
  useEffect(() => {
    const handler = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-amber-400">Project #{report.projectRequestId || "-"}</p>
            <h2 className="mt-2 text-2xl font-black text-white">{report.projectTitle}</h2>
            <p className="mt-1 text-sm text-slate-400">Company: {report.companyName} · Client: {report.clientName}</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"><XCircle size={18}/></button>
        </div>
        <div className="max-h-[78vh] overflow-y-auto p-6">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-800 bg-[#070D1C] p-4"><p className="text-xs text-slate-500">Your Material Allocation</p><p className="mt-1 font-extrabold text-white">{formatCurrency(report.supplierMaterialTotal)}</p></div>
            <div className="rounded-xl border border-slate-800 bg-[#070D1C] p-4"><p className="text-xs text-slate-500">Project Material Subtotal</p><p className="mt-1 font-extrabold text-white">{formatCurrency(report.materialSubtotal)}</p></div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4"><p className="text-xs text-emerald-300">Final Project Total</p><p className="mt-1 font-extrabold text-white">{formatCurrency(report.totalAmount)}</p></div>
          </div>
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-800">
            <div className="grid grid-cols-[1.3fr_.7fr_.7fr_.7fr] gap-3 border-b border-slate-800 bg-[#070D1C] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-500"><span>Material</span><span>Quantity</span><span>Unit Price</span><span>Total</span></div>
            {(report.items || []).map((item) => {
              const quantity = Number(item.selectedNowQuantity ?? item.selected_now_quantity ?? 0) + Number(item.selectedLaterQuantity ?? item.selected_later_quantity ?? 0);
              const unitPrice = Number(item.unitPrice ?? item.unit_price ?? 0);
              const total = Number(item.lineTotal ?? item.line_total ?? quantity * unitPrice);
              return (
                <div key={item.id} className="grid grid-cols-[1.3fr_.7fr_.7fr_.7fr] gap-3 border-b border-slate-800/70 px-4 py-4 text-sm last:border-b-0">
                  <div><p className="font-extrabold text-white">{item.itemName || item.item_name || "Material"}</p><p className="text-xs text-slate-500">{item.stageName || item.stage_name || ""}</p></div>
                  <span className="text-slate-300">{quantity.toLocaleString()} {item.unit || ""}</span>
                  <span className="text-slate-300">{formatCurrency(unitPrice)}</span>
                  <span className="font-extrabold text-emerald-400">{formatCurrency(total)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function DashboardOverview({
  summaryItems,
  pendingRequests,
  submittedQuotes,
  acceptedQuotes,
  rejectedQuotes,
  finalOrders,
  openFinalOrders,
  setActiveModule,
}) {
  return (
    <section className="space-y-6">
      <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {summaryItems.map(([title, value, Icon, label]) => (
          <button
            key={title}
            type="button"
            onClick={() => {
              if (title === "Pending" || title === "Submitted") {
                setActiveModule("quotes");
              }
              if (title === "Accepted" || title === "Rejected") {
                setActiveModule("decisions");
              }
              if (title === "Final Orders" || title === "To Arrange") {
                setActiveModule("orders");
              }
            }}
            className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 text-left shadow-xl shadow-black/20 transition hover:-translate-y-1 hover:border-amber-500/60"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
              <Icon size={23} />
            </div>
            <p className="text-sm text-slate-400">{title}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">{value}</h2>
            <p className="mt-2 text-xs text-emerald-400">{label}</p>
          </button>
        ))}
      </div>

      <div className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">Work Summary</h2>
            <p className="mt-2 text-sm text-slate-400">
              Submit quotations first. After procurement approval, open Final
              Orders to arrange materials and delivery.
            </p>
          </div>

          {finalOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveModule("orders")}
              className="flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-black transition hover:bg-amber-400"
            >
              <Truck size={18} />
              Arrange Final Orders
            </button>
          )}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          <SmallCountCard
            title="Pending Quotes"
            value={pendingRequests.length}
          />
          <SmallCountCard title="Submitted" value={submittedQuotes.length} />
          <SmallCountCard title="Accepted" value={acceptedQuotes.length} />
          <SmallCountCard title="Rejected" value={rejectedQuotes.length} />
          <SmallCountCard title="Final Orders" value={finalOrders.length} />
          <SmallCountCard
            title="Open Delivery"
            value={openFinalOrders.length}
          />
        </div>
      </div>
    </section>
  );
}

function SupplierShortageOrdersSection({ shortages = [], refresh, setStatusMessage }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const [notes, setNotes] = useState({});
  const [priceForms, setPriceForms] = useState({});
  const [savingId, setSavingId] = useState(null);

  const groups = useMemo(() => {
    const map = new Map();
    shortages.forEach((item) => {
      const key = String(
        item.projectId ||
          item.projectRequestId ||
          item.projectTitle ||
          "project",
      );

      if (!map.has(key)) {
        map.set(key, {
          key,
          projectId: item.projectId,
          projectRequestId: item.projectRequestId,
          projectTitle: item.projectTitle || "Project",
          companyName: item.companyName || "Construction Company",
          records: [],
        });
      }

      map.get(key).records.push(item);
    });

    return Array.from(map.values());
  }, [shortages]);

  const submitShortagePrice = async (item) => {
    const unitPrice = Number(
      priceForms[item.id] ?? item.shortageUnitPrice ?? 0,
    );

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setStatusMessage({
        type: "error",
        text: `Enter a valid unit price for ${item.materialName || item.material}.`,
      });
      return;
    }

    try {
      setSavingId(item.id);
      setStatusMessage({ type: "", text: "" });

      await supplierAPI.submitSupplierMaterialShortageQuote(item.id, {
        unitPrice,
        supplierNote: notes[item.id] ?? item.supplierNote ?? "",
      });

      setStatusMessage({
        type: "success",
        text: `${item.materialName || item.material} price submitted. The client can now pay the additional material amount.`,
      });

      await refresh?.();
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Failed to submit shortage material price.",
      });
    } finally {
      setSavingId(null);
    }
  };

  const updateStatus = async (item, status) => {
    try {
      setSavingId(item.id);
      setStatusMessage({ type: "", text: "" });

      await supplierAPI.updateSupplierMaterialShortageDelivery(item.id, {
        status,
        supplierNote: notes[item.id] ?? item.supplierNote ?? "",
      });

      setStatusMessage({
        type: "success",
        text:
          status === "delivered"
            ? `${item.materialName || item.material} marked delivered to site. Waiting for supervisor verification.`
            : `${item.materialName || item.material} is now out for delivery.`,
      });

      await refresh?.();
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Failed to update shortage delivery.",
      });
    } finally {
      setSavingId(null);
    }
  };

  if (groups.length === 0) return null;

  return (
    <>
      <section className="min-w-0 rounded-[1.5rem] border border-blue-500/20 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-blue-400">
              During Construction
            </p>
            <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
              Material Shortage Requests
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Enter the unit price first. After the client pays and the construction company pays the 50% supplier advance, delivery actions are unlocked.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-blue-500 hover:text-blue-300"
          >
            <RefreshCcw size={16} /> Refresh
          </button>
        </div>

        <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => {
            const priced = group.records.filter(
              (item) =>
                String(
                  item.shortageQuoteStatus ||
                    item.shortage_quote_status ||
                    "",
                ).toLowerCase() === "submitted",
            ).length;

            const delivered = group.records.filter(
              (item) =>
                ["delivered", "confirmed"].includes(
                  String(item.supplierStatus || "").toLowerCase(),
                ) ||
                ["pending_confirmation", "verified"].includes(
                  String(item.status || "").toLowerCase(),
                ),
            ).length;

            const verified = group.records.filter(
              (item) =>
                String(
                  item.supervisorConfirmationStatus || "",
                ).toLowerCase() === "confirmed" ||
                String(item.status || "").toLowerCase() === "verified",
            ).length;

            return (
              <button
                key={group.key}
                type="button"
                onClick={() => setSelectedProject(group)}
                className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-blue-500/60"
              >
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-400">
                  Project #{group.projectRequestId || group.projectId || group.key}
                </p>
                <h3 className="mt-2 text-xl font-black text-white">
                  {group.projectTitle}
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Company: {group.companyName}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-xs text-slate-500">Priced</p>
                    <p className="mt-1 font-black text-white">{priced}/{group.records.length}</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-xs text-slate-500">Delivered</p>
                    <p className="mt-1 font-black text-white">{delivered}</p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <p className="text-xs text-slate-500">Verified</p>
                    <p className="mt-1 font-black text-white">{verified}</p>
                  </div>
                </div>

                <p className="mt-4 text-sm font-extrabold text-blue-300">
                  Open shortage request →
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {selectedProject && (
        <div
          className="fixed inset-0 z-[118] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProject(null);
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-blue-400">
                  Material Shortage Request
                </p>
                <h2 className="mt-1 text-2xl font-black text-white">
                  {selectedProject.projectTitle}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <XCircle size={18} />
              </button>
            </div>

            <div className="max-h-[80vh] space-y-4 overflow-y-auto p-5">
              {selectedProject.records.map((item) => {
                const status = String(item.status || "").toLowerCase();
                const quoteStatus = String(
                  item.shortageQuoteStatus ||
                    item.shortage_quote_status ||
                    "pending",
                ).toLowerCase();
                const paymentStatus = String(
                  item.paymentStatus ||
                    item.payment_status ||
                    "pending",
                ).toLowerCase();
                const supplierPaymentStatus = String(
                  item.shortageSupplierPaymentStatus ||
                    item.shortage_supplier_payment_status ||
                    "not_paid",
                ).toLowerCase();
                const supplierStatus = String(
                  item.supplierStatus || "pending",
                ).toLowerCase();
                const supervisorStatus = String(
                  item.supervisorConfirmationStatus ||
                    "waiting_for_supplier",
                ).toLowerCase();

                const quantity = Number(
                  item.requestedQuantity || item.quantity || 0,
                );
                const unitPrice = Number(item.shortageUnitPrice || 0);
                const totalAmount = Number(item.shortageTotalAmount || 0);
                const supplierPaidAmount = Number(
                  item.shortageSupplierPaidAmount || 0,
                );

                const verified =
                  supervisorStatus === "confirmed" || status === "verified";
                const canQuote =
                  status === "sent_to_supplier" &&
                  quoteStatus !== "submitted";
                const clientPaid = paymentStatus === "completed";
                const deliveryUnlocked =
                  clientPaid &&
                  ["advance_paid", "settled"].includes(supplierPaymentStatus);

                return (
                  <div
                    key={item.id}
                    className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                          {item.materialName || item.material}
                        </p>
                        <h3 className="mt-1 text-xl font-black text-white">
                          {quantity} {item.unit || ""}
                        </h3>
                        <p className="mt-2 text-sm text-slate-400">
                          Supervisor: {item.supervisorName || "Supervisor"}
                        </p>
                        {item.companyNote && (
                          <p className="mt-2 text-sm text-blue-200">
                            Company: {item.companyNote}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-bold text-blue-300">
                          {status.replaceAll("_", " ")}
                        </span>
                        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-bold text-slate-300">
                          Payment: {paymentStatus.replaceAll("_", " ")}
                        </span>
                      </div>
                    </div>

                    {canQuote && (
                      <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <p className="font-extrabold text-amber-300">
                          Enter Shortage Material Price
                        </p>
                        <p className="mt-1 text-sm text-slate-300">
                          Required quantity: {quantity} {item.unit || ""}. Enter only the unit price. The system calculates the total automatically.
                        </p>

                        <div className="mt-4 grid gap-3 md:grid-cols-[.8fr_1.4fr_auto]">
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={
                              priceForms[item.id] ??
                              (unitPrice > 0 ? unitPrice : "")
                            }
                            onChange={(event) =>
                              setPriceForms((current) => ({
                                ...current,
                                [item.id]: event.target.value,
                              }))
                            }
                            placeholder="Unit price"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                          />

                          <input
                            type="text"
                            value={notes[item.id] ?? item.supplierNote ?? ""}
                            onChange={(event) =>
                              setNotes((current) => ({
                                ...current,
                                [item.id]: event.target.value,
                              }))
                            }
                            placeholder="Supplier note (optional)"
                            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                          />

                          <button
                            type="button"
                            disabled={savingId === item.id}
                            onClick={() => submitShortagePrice(item)}
                            className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                          >
                            {savingId === item.id ? "Submitting..." : "Submit Price"}
                          </button>
                        </div>
                      </div>
                    )}

                    {quoteStatus === "submitted" && totalAmount > 0 && (
                      <div className="mt-5 grid gap-3 sm:grid-cols-3">
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                          <p className="text-xs text-slate-500">Unit Price</p>
                          <p className="mt-1 font-extrabold text-white">
                            {formatCurrency(unitPrice)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                          <p className="text-xs text-slate-500">Total</p>
                          <p className="mt-1 font-extrabold text-white">
                            {formatCurrency(totalAmount)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                          <p className="text-xs text-slate-500">Supplier Paid</p>
                          <p className="mt-1 font-extrabold text-emerald-300">
                            {formatCurrency(supplierPaidAmount)}
                          </p>
                        </div>
                      </div>
                    )}

                    {quoteStatus === "submitted" && !clientPaid && (
                      <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                        <p className="font-extrabold text-amber-300">
                          Waiting for Client Payment
                        </p>
                        <p className="mt-1 text-sm text-slate-300">
                          Your price was submitted successfully. Delivery remains locked until the client pays and the construction company pays the supplier advance.
                        </p>
                      </div>
                    )}

                    {clientPaid && !deliveryUnlocked && !verified && (
                      <div className="mt-5 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4">
                        <p className="font-extrabold text-blue-300">
                          Client Paid — Waiting for 50% Supplier Advance
                        </p>
                        <p className="mt-1 text-sm text-slate-300">
                          The construction company must pay your 50% advance before delivery actions are enabled.
                        </p>
                      </div>
                    )}

                    {deliveryUnlocked && !verified && (
                      <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                        <p className="font-extrabold text-emerald-300">
                          50% advance received — delivery unlocked
                        </p>
                        <p className="mt-1 text-sm text-slate-300">
                          Prepare the shortage material, dispatch it, and mark it Delivered to Site after physical arrival.
                        </p>
                      </div>
                    )}

                    {quoteStatus === "submitted" && (
                      <textarea
                        rows="2"
                        value={notes[item.id] ?? item.supplierNote ?? ""}
                        onChange={(event) =>
                          setNotes((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                        disabled={verified || !deliveryUnlocked}
                        placeholder="Delivery note to company and supervisor"
                        className="mt-4 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500 disabled:opacity-60"
                      />
                    )}

                    {!verified && deliveryUnlocked && (
                      <div className="mt-4 flex flex-wrap gap-3">
                        {supplierStatus !== "delivered" && (
                          <button
                            type="button"
                            disabled={savingId === item.id}
                            onClick={() => updateStatus(item, "delivering")}
                            className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm font-extrabold text-blue-300 disabled:opacity-50"
                          >
                            Out for Delivery
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={
                            savingId === item.id ||
                            supplierStatus === "delivered"
                          }
                          onClick={() => updateStatus(item, "delivered")}
                          className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                        >
                          {supplierStatus === "delivered"
                            ? "Delivered to Site"
                            : "Delivered to Site"}
                        </button>
                      </div>
                    )}

                    {verified && (
                      <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-extrabold text-emerald-300">
                        Received & Verified by supervisor
                        {supplierPaymentStatus !== "settled" && (
                          <span className="block mt-1 text-xs font-normal text-slate-300">
                            Waiting for the construction company to pay the remaining supplier balance.
                          </span>
                        )}
                      </div>
                    )}

                    {supplierPaymentStatus === "settled" && (
                      <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-extrabold text-emerald-300">
                        Supplier payment fully settled.
                      </div>
                    )}

                    {item.supervisorIssueNote && (
                      <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
                        Issue: {item.supervisorIssueNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FinalOrdersSection({
  orders,
  deliveryForms,
  dirtyDeliveryItems,
  updateDeliveryForm,
  saveDeliveryArrangement,
  savingItemId,
  refreshFinalOrders,
}) {
  const [selectedProject, setSelectedProject] = useState(null);
  const groups = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const key = String(order.projectRequestId || order.projectTitle || order.id);
      if (!map.has(key)) {
        map.set(key, {
          key,
          projectRequestId: order.projectRequestId,
          projectTitle: order.projectTitle,
          companyName: order.companyName,
          orders: [],
        });
      }
      map.get(key).orders.push(order);
    });
    return Array.from(map.values());
  }, [orders]);

  const activeSelectedProject = selectedProject
    ? groups.find((group) => group.key === selectedProject.key) || selectedProject
    : null;

  return (
    <>
      <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-amber-400">Supplier Delivery Workspace</p>
            <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">Final Orders & Delivery Arrangement</h2>
            <p className="mt-1 text-sm text-slate-400">Final orders are grouped project-wise. Open a project card to use the existing delivery arrangement workspace.</p>
          </div>
          <button type="button" onClick={refreshFinalOrders} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300 sm:w-auto"><RefreshCcw size={16}/> Refresh Orders</button>
        </div>
        <div className="grid min-w-0 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => {
            const items = group.orders.flatMap((order) => order.items || []);
            const verified = items.filter((item) => String(item.supervisorConfirmationStatus || "").toLowerCase() === "confirmed").length;
            const delivered = items.filter((item) => String(item.status || "").toLowerCase() === "delivered").length;
            const orderTotal = group.orders.reduce((sum, order) => sum + Number(order.orderTotal || 0), 0);
            const paid = group.orders.reduce((sum, order) => sum + Number(order.supplierPaidAmount || 0), 0);
            return (
              <button key={group.key} type="button" onClick={() => setSelectedProject(group)} className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60">
                <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project #{group.projectRequestId || group.key}</p>
                <h3 className="mt-2 text-xl font-black text-white">{group.projectTitle}</h3>
                <p className="mt-1 text-sm text-slate-400">Company: {group.companyName}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><p className="text-xs text-slate-500">Order Total</p><p className="mt-1 font-extrabold text-white">{formatCurrency(orderTotal)}</p></div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><p className="text-xs text-slate-500">Paid</p><p className="mt-1 font-extrabold text-emerald-300">{formatCurrency(paid)}</p></div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><p className="text-xs text-slate-500">Delivered</p><p className="mt-1 font-extrabold text-white">{delivered}/{items.length}</p></div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"><p className="text-xs text-slate-500">Verified</p><p className="mt-1 font-extrabold text-white">{verified}/{items.length}</p></div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300"><span>Open delivery arrangement</span><span>→</span></div>
              </button>
            );
          })}
        </div>
      </section>
      {activeSelectedProject && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProject(null); }}>
          <div className="max-h-[94vh] w-full max-w-7xl overflow-hidden rounded-[2rem] border border-slate-700 bg-[#070A0F] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
              <div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project Delivery Details</p><h2 className="mt-1 text-2xl font-black text-white">{activeSelectedProject.projectTitle}</h2></div>
              <button type="button" onClick={() => setSelectedProject(null)} className="rounded-xl border border-slate-700 p-2 text-slate-300 hover:border-red-500 hover:text-red-300"><XCircle size={18}/></button>
            </div>
            <div className="max-h-[82vh] overflow-y-auto p-5">
              <FinalOrdersDetailsSection orders={activeSelectedProject.orders} deliveryForms={deliveryForms} dirtyDeliveryItems={dirtyDeliveryItems} updateDeliveryForm={updateDeliveryForm} saveDeliveryArrangement={saveDeliveryArrangement} savingItemId={savingItemId} refreshFinalOrders={refreshFinalOrders} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function FinalOrdersDetailsSection({
  orders,
  deliveryForms,
  dirtyDeliveryItems,
  updateDeliveryForm,
  saveDeliveryArrangement,
  savingItemId,
  refreshFinalOrders,
}) {
  const [filter, setFilter] = useState("all");

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) => {
        const counts = getOrderDeliveryCounts(order);

        if (filter === "open") {
          return !["completed", "cancelled"].includes(order.status);
        }

        if (filter === "delivering") {
          return counts.delivering > 0 || counts.delivered > 0;
        }

        if (filter === "supervisor") {
          return counts.awaitingSupervisor > 0 || counts.issues > 0;
        }

        if (filter === "completed") {
          return (
            order.status === "completed" ||
            (counts.total > 0 && counts.supervisorConfirmed === counts.total)
          );
        }

        return true;
      }),
    [orders, filter],
  );

  const summary = useMemo(
    () =>
      orders.reduce(
        (result, order) => {
          const counts = getOrderDeliveryCounts(order);

          result.orders += 1;
          result.items += counts.total;
          result.delivering += counts.delivering;
          result.awaitingSupervisor += counts.awaitingSupervisor;
          result.issues += counts.issues;

          return result;
        },
        {
          orders: 0,
          items: 0,
          delivering: 0,
          awaitingSupervisor: 0,
          issues: 0,
        },
      ),
    [orders],
  );

  const filters = [
    ["all", "All Orders"],
    ["open", "Open"],
    ["delivering", "In Delivery"],
    ["supervisor", "Supervisor Review"],
    ["completed", "Completed"],
  ];

  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-5 shadow-xl shadow-black/20">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-amber-400">
              Supplier Delivery Workspace
            </p>
            <h2 className="mt-2 text-xl font-extrabold leading-tight text-white sm:text-2xl">
              Final Orders
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Arrange delivery or progress each material through the instant action button.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshFinalOrders}
            className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 px-5 py-3 text-sm font-extrabold text-slate-200 transition hover:border-amber-500 hover:text-amber-300"
          >
            <RefreshCcw size={17} />
            Refresh Orders
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <SmallCountCard title="Orders" value={summary.orders} />
          <SmallCountCard title="Material Items" value={summary.items} />
          <SmallCountCard title="Out for Delivery" value={summary.delivering} />
          <SmallCountCard
            title="Waiting for Supervisor"
            value={summary.awaitingSupervisor}
          />
          <SmallCountCard title="Issues" value={summary.issues} />
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {filters.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`rounded-full border px-4 py-2 text-xs font-extrabold transition ${
                filter === id
                  ? "border-amber-500 bg-amber-500 text-black"
                  : "border-slate-700 bg-[#0B1120] text-slate-300 hover:border-amber-500/60 hover:text-amber-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-950/70 p-6 text-slate-400">
          No final orders match this filter.
        </div>
      ) : (
        filteredOrders.map((order) => (
          <FinalOrderCard
            key={order.id}
            order={order}
            deliveryForms={deliveryForms}
            dirtyDeliveryItems={dirtyDeliveryItems}
            updateDeliveryForm={updateDeliveryForm}
            saveDeliveryArrangement={saveDeliveryArrangement}
            savingItemId={savingItemId}
            refreshFinalOrders={refreshFinalOrders}
          />
        ))
      )}
    </section>
  );
}

function FinalOrderCard({
  order,
  deliveryForms,
  dirtyDeliveryItems,
  updateDeliveryForm,
  saveDeliveryArrangement,
  savingItemId,
  refreshFinalOrders,
}) {
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  const counts = getOrderDeliveryCounts(order);

  const actionableItems = order.items.filter((item) => {
    const itemStatus = String(item.status || "pending").toLowerCase();
    const supervisorStatus = String(
      item.supervisorConfirmationStatus || "waiting_for_delivery",
    ).toLowerCase();

    return (
      ["pending", "confirmed", "delivering"].includes(itemStatus) &&
      supervisorStatus !== "confirmed"
    );
  });

  const actionableItemIds = actionableItems.map((item) => Number(item.id));
  const allActionableSelected =
    actionableItemIds.length > 0 &&
    actionableItemIds.every((id) => selectedItemIds.includes(id));

  const toggleItemSelection = (itemId) => {
    const id = Number(itemId);

    setSelectedItemIds((current) =>
      current.includes(id)
        ? current.filter((selectedId) => selectedId !== id)
        : [...current, id],
    );
  };

  const toggleSelectAllItems = () => {
    setSelectedItemIds((current) => {
      const allSelected =
        actionableItemIds.length > 0 &&
        actionableItemIds.every((id) => current.includes(id));

      return allSelected ? [] : actionableItemIds;
    });
  };

  const runBulkDeliveryStep = async (fromStatus, toStatus) => {
    const selectedItems = order.items.filter(
      (item) =>
        selectedItemIds.includes(Number(item.id)) &&
        String(item.status || "pending").toLowerCase() === fromStatus &&
        String(
          item.supervisorConfirmationStatus || "waiting_for_delivery",
        ).toLowerCase() !== "confirmed",
    );

    if (selectedItems.length === 0) return;

    try {
      setIsBulkSaving(true);

      for (const item of selectedItems) {
        await saveDeliveryArrangement(order, item, toStatus);
      }

      await refreshFinalOrders?.();
    } finally {
      setIsBulkSaving(false);
    }
  };
  const totalOrderedQuantity = order.items.reduce(
    (total, item) =>
      total + item.orderedNowQuantity + item.orderedLaterQuantity,
    0,
  );
  const completedForProgress =
    counts.supervisorConfirmed +
    counts.awaitingSupervisor * 0.85 +
    counts.delivered * 0.75 +
    counts.delivering * 0.5 +
    counts.confirmed * 0.25;
  const progress =
    counts.total > 0
      ? Math.min(100, Math.round((completedForProgress / counts.total) * 100))
      : 0;

  return (
    <article className="overflow-hidden rounded-[2rem] border border-amber-500/20 bg-slate-950/70 shadow-xl shadow-black/20">
      <div className="border-b border-slate-800 bg-gradient-to-r from-amber-500/10 via-slate-950 to-slate-950 p-6">
        <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.28em] text-amber-400">
              Final Purchase Order #{order.id}
            </p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">
              {order.projectTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {order.reportTitle} · {order.companyName}
            </p>
          </div>

          <span
            className={`w-fit rounded-full border px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] ${getStatusBadgeClass(
              order.status,
            )}`}
          >
            {getOrderStatusLabel(order.status)}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <OrderInfo
            label="Payment Terms"
            value={order.supplierPaymentTerms.replaceAll("_", " ")}
          />
          <OrderInfo
            label="Transport"
            value={`${order.transportResponsibility} responsible`}
          />
          <OrderInfo
            label="Preferred Delivery Date"
            value={formatDate(order.preferredDeliveryDate)}
          />
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between gap-3 text-xs font-bold text-slate-400">
            <span>Delivery progress</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-amber-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          <OrderStatusCount label="Pending" value={counts.pending} />
          <OrderStatusCount label="Confirmed" value={counts.confirmed} />
          <OrderStatusCount
            label="Out for Delivery"
            value={counts.delivering}
          />
          <OrderStatusCount label="Delivered" value={counts.delivered} />
          <OrderStatusCount
            label="Supervisor Verified"
            value={counts.supervisorConfirmed}
          />
          <OrderStatusCount label="Issues" value={counts.issues} />
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MoneyCard label="Order Total" value={order.orderTotal} />
          <MoneyCard label="Already Paid" value={order.supplierPaidAmount} />
          <MoneyCard
            label="Pending From Company"
            value={order.supplierPendingAmount}
          />
          <MoneyCard label="Transport Charge" value={order.transportCharge} />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
            <h3 className="text-lg font-extrabold text-white">
              Delivery Location
            </h3>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              {order.deliveryAddress}
            </p>
            <div className="mt-4 space-y-2 text-sm text-slate-400">
              <p>Site contact: {order.siteContactName || "Not provided"}</p>
              <p>Site phone: {order.siteContactPhone || "Not provided"}</p>
              <p>Company email: {order.companyEmail || "Not provided"}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
            <h3 className="text-lg font-extrabold text-white">
              Transport Arrangement
            </h3>
            <div className="mt-3 space-y-2 text-sm text-slate-300">
              <p>
                Responsibility:{" "}
                <span className="font-bold text-amber-300">
                  {order.transportResponsibility}
                </span>
              </p>
              <p>Contact: {order.transportContactName || "Not provided"}</p>
              <p>Phone: {order.transportContactPhone || "Not provided"}</p>
              <p>Note: {order.transportNote || "No transport note"}</p>
            </div>
          </div>
        </div>

        {(order.companyNote || order.supplierNote) && (
          <div className="rounded-3xl border border-blue-500/20 bg-blue-500/10 p-5">
            <h3 className="font-extrabold text-blue-200">Order Notes</h3>
            {order.companyNote && (
              <p className="mt-2 text-sm leading-6 text-blue-100">
                Company: {order.companyNote}
              </p>
            )}
            {order.supplierNote && (
              <p className="mt-2 text-sm leading-6 text-blue-100">
                Supplier: {order.supplierNote}
              </p>
            )}
          </div>
        )}

        <div>
          <div className="mb-4 flex flex-col justify-between gap-2 md:flex-row md:items-end">
            <div>
              <h3 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
                Accepted Materials
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                {order.items.length} accepted items · {totalOrderedQuantity}{" "}
                total units
              </p>
            </div>
            <p className="text-sm font-bold text-amber-300">
              Advance each material through its immediate next step.
            </p>
          </div>

          <div className="mb-4 rounded-2xl border border-slate-800 bg-[#070D1C] p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-extrabold text-white">
                <input
                  type="checkbox"
                  checked={allActionableSelected}
                  onChange={toggleSelectAllItems}
                  disabled={actionableItemIds.length === 0 || isBulkSaving}
                  className="h-5 w-5 rounded border-slate-600 bg-slate-950 accent-amber-500"
                />
                Select All Materials
                <span className="text-xs font-bold text-slate-500">
                  ({selectedItemIds.length} selected)
                </span>
              </label>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  disabled={
                    isBulkSaving ||
                    !order.items.some(
                      (item) =>
                        selectedItemIds.includes(Number(item.id)) &&
                        String(item.status || "").toLowerCase() === "pending",
                    )
                  }
                  onClick={() => runBulkDeliveryStep("pending", "confirmed")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm font-extrabold text-amber-300 transition hover:bg-amber-500 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <PackageCheck size={16} />
                  {isBulkSaving ? "Updating..." : "Start Preparing Selected"}
                </button>

                <button
                  type="button"
                  disabled={
                    isBulkSaving ||
                    !order.items.some(
                      (item) =>
                        selectedItemIds.includes(Number(item.id)) &&
                        String(item.status || "").toLowerCase() === "confirmed",
                    )
                  }
                  onClick={() => runBulkDeliveryStep("confirmed", "delivering")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm font-extrabold text-blue-300 transition hover:bg-blue-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Truck size={16} />
                  {isBulkSaving ? "Updating..." : "Dispatch Selected"}
                </button>

                <button
                  type="button"
                  disabled={
                    isBulkSaving ||
                    !order.items.some(
                      (item) =>
                        selectedItemIds.includes(Number(item.id)) &&
                        String(item.status || "").toLowerCase() === "delivering",
                    )
                  }
                  onClick={() => runBulkDeliveryStep("delivering", "delivered")}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCircle2 size={16} />
                  {isBulkSaving ? "Updating..." : "Mark Selected Delivered"}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {order.items.map((item) => (
              <FinalOrderItemArrangement
                key={item.id}
                order={order}
                item={item}
                form={deliveryForms[item.id] || buildDeliveryForm(order, item)}
                isDirty={Boolean(dirtyDeliveryItems[item.id])}
                updateDeliveryForm={updateDeliveryForm}
                saveDeliveryArrangement={saveDeliveryArrangement}
                isSaving={savingItemId === item.id}
                isSelected={selectedItemIds.includes(Number(item.id))}
                toggleSelection={toggleItemSelection}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function FinalOrderItemArrangement({
  order,
  item,
  form,
  isDirty,
  updateDeliveryForm,
  saveDeliveryArrangement,
  isSaving,
  isSelected,
  toggleSelection,
}) {
  // Legacy records may still have "now" and "later" quantities in the DB.
  // The simplified UI treats their sum as one ordered quantity.
  const totalQuantity =
    Number(item.orderedNowQuantity || 0) +
    Number(item.orderedLaterQuantity || 0);
  const savedDeliveryDate = toDateInputValue(item.deliveryDate);
  const minimumDeliveryDate = toDateInputValue(order.preferredDeliveryDate);
  const supervisorConfirmationStatus =
    item.supervisorConfirmationStatus ||
    (item.status === "delivered"
      ? "pending_confirmation"
      : "waiting_for_delivery");
  const isSupervisorFinalized = supervisorConfirmationStatus === "confirmed";
  const requiredAdvance = Number(order.orderTotal || 0) * 0.5;
  const hasAdvancePayment =
    Boolean(order.advancePaid) ||
    Number(order.supplierPaidAmount || 0) + 0.01 >= requiredAdvance;
  const isPaymentLocked = !hasAdvancePayment && !isSupervisorFinalized;

  return (
    <div
      className={`rounded-3xl border p-5 transition ${
        isDirty
          ? "border-amber-500/60 bg-amber-500/[0.06]"
          : "border-slate-800 bg-[#0B1120]"
      }`}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={Boolean(isSelected)}
            onChange={() => toggleSelection(item.id)}
            disabled={
              isSaving ||
              isPaymentLocked ||
              isSupervisorFinalized ||
              ["delivered", "cancelled"].includes(
                String(item.status || "").toLowerCase(),
              )
            }
            className="mt-1 h-5 w-5 shrink-0 rounded border-slate-600 bg-slate-950 accent-amber-500 disabled:opacity-40"
            aria-label={`Select ${item.itemName}`}
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            {item.stageName || `Stage ${item.stageOrder}`}
          </p>
          <h4 className="mt-1 text-xl font-extrabold text-white">
            {item.itemName}
          </h4>
          <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
            <span
              className={`rounded-full border px-3 py-1 ${getStatusBadgeClass(
                item.status,
              )}`}
            >
              Status: {getItemStatusLabel(item.status)}
            </span>
            <span
              className={`rounded-full border px-3 py-1 ${
                supervisorConfirmationStatus === "confirmed"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : supervisorConfirmationStatus === "issue_reported"
                    ? "border-red-500/30 bg-red-500/10 text-red-300"
                    : "border-blue-500/30 bg-blue-500/10 text-blue-300"
              }`}
            >
              Supervisor: {getSupervisorStatusLabel(supervisorConfirmationStatus)}
            </span>
          </div>
          </div>
        </div>

        <div className="text-left lg:text-right">
          <p className="text-sm text-slate-400">
            Ordered Quantity: {totalQuantity} {item.unit}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Unit Price: {formatCurrency(item.unitPrice)}
          </p>
          <p className="mt-2 text-xl font-extrabold text-emerald-400">
            {formatCurrency(item.lineTotal)}
          </p>
        </div>
      </div>

      {isPaymentLocked && (
        <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="font-extrabold text-amber-300">
            Waiting for 50% company advance
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-300">
            Delivery actions are locked until the construction company pays at
            least {formatCurrency(requiredAdvance)} for this supplier order.
          </p>
        </div>
      )}

      {hasAdvancePayment && !isSupervisorFinalized && (
        <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="font-extrabold text-emerald-300">
            50% advance received — delivery unlocked
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Prepare materials and mark Delivered to Site after physical arrival.
          </p>
        </div>
      )}

      {supervisorConfirmationStatus === "issue_reported" && (
        <div className="mt-4 rounded-2xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="font-extrabold text-red-300">
            Delivery issue reported — action required
          </p>
          <p className="mt-1 text-sm text-slate-300">
            {item.supervisorIssueNote ||
              "Correct the issue and re-dispatch or deliver replacement materials."}
          </p>
        </div>
      )}

      {supervisorConfirmationStatus === "confirmed" && (
        <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
          <p className="font-extrabold text-emerald-300">Delivered & Verified</p>
          <p className="mt-1 text-sm text-slate-300">
            The project supervisor has physically received and verified this
            material.
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_1.3fr]">
        <div>
          <label className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
            Supplier Delivery Date
          </label>
          <input
            type="date"
            disabled={isSupervisorFinalized || isPaymentLocked}
            min={minimumDeliveryDate || undefined}
            value={toDateInputValue(form.deliveryDate)}
            onChange={(event) =>
              updateDeliveryForm(item.id, "deliveryDate", event.target.value)
            }
            className="mt-2 w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:opacity-60"
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Company preferred date:{" "}
            <span className="font-bold text-amber-300">
              {formatDate(order.preferredDeliveryDate)}
            </span>
            {savedDeliveryDate && (
              <span className="block">
                Last saved date: {formatDate(savedDeliveryDate)}
              </span>
            )}
          </p>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
            Delivery Note
          </label>
          <textarea
            disabled={isSupervisorFinalized || isPaymentLocked}
            rows="3"
            value={form.deliveryNote || ""}
            onChange={(event) =>
              updateDeliveryForm(item.id, "deliveryNote", event.target.value)
            }
            placeholder="Vehicle, driver, loading, or delivery note"
            className="mt-2 w-full resize-none rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:opacity-60"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-800 pt-4 md:flex-row md:items-center">
        <div>
          {isDirty ? (
            <p className="text-xs font-bold text-amber-300">
              Date or note changed — update status using the action button.
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Saved database status:{" "}
              <strong className="text-white">{getItemStatusLabel(item.status)}</strong>
            </p>
          )}

          {item.supervisorConfirmedQuantity !== null &&
            item.supervisorConfirmedQuantity !== undefined && (
              <p className="mt-1 text-xs text-slate-400">
                Supervisor received: {item.supervisorConfirmedQuantity} {item.unit}
              </p>
            )}

          {(item.supervisorConfirmationNote || item.supervisorIssueNote) && (
            <p className="mt-1 text-xs text-slate-400">
              {item.supervisorConfirmationNote || item.supervisorIssueNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSupervisorFinalized && !isPaymentLocked && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => updateDeliveryForm(item.id, "status", "cancelled")}
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs font-bold text-red-300 transition hover:bg-red-500 hover:text-white"
            >
              Cancel Item
            </button>
          )}

          {item.status === "pending" && (
            <button
              type="button"
              disabled={isSaving || isPaymentLocked}
              onClick={() => saveDeliveryArrangement(order, item, "confirmed")}
              className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-2.5 text-sm font-extrabold text-amber-300 transition hover:bg-amber-500 hover:text-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PackageCheck size={16} />
              {isSaving ? "Saving..." : "Start Preparing Materials"}
            </button>
          )}

          {item.status === "confirmed" && (
            <button
              type="button"
              disabled={isSaving || isPaymentLocked}
              onClick={() => saveDeliveryArrangement(order, item, "delivering")}
              className="flex items-center gap-2 rounded-xl border border-blue-500/40 bg-blue-500/10 px-5 py-2.5 text-sm font-extrabold text-blue-300 transition hover:bg-blue-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Truck size={16} />
              {isSaving ? "Saving..." : "Dispatch / Out for Delivery"}
            </button>
          )}

          {item.status === "delivering" && (
            <button
              type="button"
              disabled={isSaving || isPaymentLocked}
              onClick={() => saveDeliveryArrangement(order, item, "delivered")}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 size={16} />
              {isSaving ? "Saving..." : "Mark Delivered to Site"}
            </button>
          )}

          {item.status === "delivered" && (
            <span className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-300">
              <CheckCircle2 size={14} /> Delivered (Waiting Supervisor)
            </span>
          )}

          {item.status === "cancelled" && (
            <span className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-bold text-red-300">
              Item Cancelled
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function OrderStatusCount({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-white">{value}</p>
    </div>
  );
}

function OrderInfo({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <p className="text-xs uppercase tracking-[0.15em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 font-extrabold capitalize text-white">{value}</p>
    </div>
  );
}

function MoneyCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
      <p className="text-xs uppercase tracking-[0.15em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-xl font-extrabold text-emerald-400">
        {formatCurrency(value)}
      </p>
    </div>
  );
}

function SmallCountCard({ title, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
      <p className="text-sm text-slate-400">{title}</p>
      <h3 className="mt-2 text-3xl font-extrabold text-white">{value}</h3>
    </div>
  );
}

function SupplierQuoteRequestCard({
  request,
  form,
  getMaterialDetails,
  updateItemDetails,
  updateFormField,
  getMaterialLineTotal,
  total,
  submitQuote,
  readOnly,
}) {
  const groupedStages = Object.values(
    groupMaterialsByStage(request.stageMaterials),
  );
  const priceableMaterials = request.stageMaterials.filter(isPriceableMaterial);
  const quoteStatus = String(request.quoteStatus || "").toLowerCase();
  const isAccepted = quoteStatus === "accepted";
  const isRejected = quoteStatus === "rejected";
  const disableInputs = readOnly || isAccepted;

  return (
    <article className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
            Material Quote Request
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            {request.title}
          </h2>
          <div className="mt-3 grid gap-2 text-sm text-slate-400 md:grid-cols-2">
            <p>Company: {request.companyName}</p>
            <p>Location: {request.projectLocation}</p>
            <p>Project Type: {request.projectType}</p>
            <p>Site Size: {request.siteSize}</p>
            <p>Floors: {request.numberOfFloors}</p>
            <p>
              Requested:{" "}
              {request.requestedAt
                ? new Date(request.requestedAt).toLocaleString()
                : "Not available"}
            </p>
          </div>
        </div>

        <span
          className={`w-fit rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-[0.2em] ${
            isAccepted
              ? "bg-emerald-500/10 text-emerald-400"
              : isRejected
                ? "bg-red-500/10 text-red-400"
                : request.quoteId
                  ? "bg-blue-500/10 text-blue-300"
                  : "bg-amber-500/10 text-amber-400"
          }`}
        >
          {request.quoteStatus || request.status}
        </span>
      </div>

      {request.message && (
        <div className="mb-5 rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-sm leading-6 text-blue-200">
          <strong>Company Message:</strong> {request.message}
        </div>
      )}

      {request.supervisorReport && (
        <div className="mb-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-400">
            Supervisor Site Report
          </p>
          <pre className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-300">
            {request.supervisorReport}
          </pre>
        </div>
      )}

      <div className="mb-6 rounded-3xl border border-slate-800 bg-[#0B1120] p-5">
        <h3 className="mb-4 text-xl font-extrabold text-white">
          Stage-wise Materials
        </h3>

        <div className="space-y-4">
          {groupedStages.map((stage) => (
            <div
              key={`${stage.stageOrder}-${stage.stageName}`}
              className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
            >
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-sm font-extrabold text-amber-400">
                  {stage.stageOrder}
                </span>
                <h4 className="font-extrabold text-white">{stage.stageName}</h4>
              </div>

              <div className="space-y-2">
                {stage.items.map((material) => {
                  const isPriceable = isPriceableMaterial(material);

                  return (
                    <div
                      key={material.id}
                      className="rounded-xl border border-slate-700 bg-[#070A0F] p-3"
                    >
                      <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
                        <div>
                          <p className="font-bold text-white">
                            {material.noMaterialRequired
                              ? "None - No material required"
                              : material.itemName}
                          </p>

                          {material.description && (
                            <p className="mt-1 text-sm text-slate-400">
                              {material.noMaterialRequired
                                ? "Reason: "
                                : "Description: "}
                              {material.description}
                            </p>
                          )}
                        </div>

                        {isPriceable ? (
                          <span className="w-fit rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
                            Quantity: {material.quantity} {material.unit}
                          </span>
                        ) : (
                          <span className="w-fit rounded-full bg-slate-800 px-3 py-1 text-xs font-bold text-slate-400">
                            No price needed
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 p-5">
        <div className="mb-5">
          <h3 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
            Enter Item-wise Prices
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Enter the unit price for each requested material. The system calculates
            the line total using required quantity × unit price.
          </p>
        </div>

        {priceableMaterials.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-slate-400">
            No priceable material rows found.
          </div>
        ) : (
          <div className="space-y-4">
            {priceableMaterials.map((material) => {
              const details = getMaterialDetails(request, material);
              const lineTotal = getMaterialLineTotal(request, material);

              return (
                <MaterialPriceRow
                  key={material.id}
                  request={request}
                  material={material}
                  details={details}
                  lineTotal={lineTotal}
                  updateItemDetails={updateItemDetails}
                  disabled={disableInputs}
                />
              );
            })}
          </div>
        )}

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_0.8fr]">
          <div className="space-y-3">
            <input
              type="text"
              value={form.deliveryTime || ""}
              onChange={(event) =>
                updateFormField(request.id, "deliveryTime", event.target.value)
              }
              disabled={disableInputs}
              placeholder="Overall delivery time. Example: 3 days"
              className="w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <textarea
              value={form.availabilityNote || ""}
              onChange={(event) =>
                updateFormField(
                  request.id,
                  "availabilityNote",
                  event.target.value,
                )
              }
              disabled={disableInputs}
              rows="3"
              placeholder="Overall availability note. Example: Cement 30 bags now, 20 bags after two days."
              className="w-full resize-none rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            />

            <textarea
              value={form.supplierNote || ""}
              onChange={(event) =>
                updateFormField(request.id, "supplierNote", event.target.value)
              }
              disabled={disableInputs}
              rows="3"
              placeholder="General note to construction company"
              className="w-full resize-none rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>

          <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-amber-400">
              Total Amount
            </p>
            <h3 className="mt-3 text-4xl font-extrabold text-white">
              {formatCurrency(total)}
            </h3>
            <p className="mt-3 text-sm text-slate-300">
              Total is calculated using required quantity × unit price.
            </p>

            {request.companyResponseNote && (
              <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-300">
                Company note: {request.companyResponseNote}
              </div>
            )}

            {!readOnly && (
              <button
                type="button"
                disabled={isAccepted || priceableMaterials.length === 0}
                onClick={() => submitQuote(request)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={18} />
                {request.quoteId ? "Update Quotation" : "Submit Quotation"}
              </button>
            )}

            {isAccepted && (
              <p className="mt-3 text-sm font-bold text-emerald-400">
                This quotation was accepted by the construction company.
              </p>
            )}

            {isRejected && (
              <p className="mt-3 text-sm font-bold text-red-400">
                This quotation was rejected by the construction company.
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function MaterialPriceRow({
  request,
  material,
  details,
  lineTotal,
  updateItemDetails,
  disabled,
}) {
  const requiredQty = toNumber(material.quantity);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr_0.8fr] xl:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            {material.stageName}
          </p>
          <h4 className="mt-1 text-lg font-extrabold text-white">
            {material.itemName}
          </h4>
          <p className="mt-2 text-sm text-slate-400">
            Required: {requiredQty} {material.unit}
          </p>
          {material.description && (
            <p className="mt-1 text-sm text-slate-500">
              {material.description}
            </p>
          )}
        </div>

        <div>
          <label className="text-xs text-slate-500">Unit Price</label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={details.unitPrice || ""}
            onChange={(event) =>
              updateItemDetails(request.id, material, {
                unitPrice: event.target.value,
              })
            }
            placeholder="0.00"
            disabled={disabled}
            className="mt-2 w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div>
          <p className="text-xs text-slate-500">Line Total</p>
          <p className="mt-3 text-2xl font-extrabold text-emerald-400">
            {formatCurrency(lineTotal)}
          </p>
        </div>
      </div>

      <div className="mt-3">
        <input
          type="text"
          value={details.itemNote || ""}
          onChange={(event) =>
            updateItemDetails(request.id, material, {
              itemNote: event.target.value,
            })
          }
          disabled={disabled}
          placeholder="Optional item note"
          className="w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-sm text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
        />
      </div>
    </div>
  );
}

function SupplierIssuesPanel() {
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
      ? `${existingReply}\n\nSupplier Reply: ${userText}`
      : `Supplier Reply: ${userText}`;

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
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">Report a Problem</h2>
        <p className="mt-1 text-sm text-slate-400">
          Facing issues with quotation submission, delivery sync, or advance payments? Send a report directly to the Admin.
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
            placeholder="Issue Subject (e.g. Quotation sync or delivery confirmation error)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <textarea
            rows="3"
            placeholder="Describe your issue or concern clearly..."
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

export default SupplierDashboard;