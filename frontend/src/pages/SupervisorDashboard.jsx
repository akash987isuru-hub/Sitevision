// SITEVISION SUPERVISOR DASHBOARD - SUPPLIER DELIVERY VERIFICATION + ALERTS 2026-08-19
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Send,
  CalendarDays,
  X,
  ClipboardCheck,
  ClipboardList,
  Hammer,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  RefreshCcw,
  ShieldCheck,
  UserCheck,
  MapPin,
  Home,
  Ruler,
  Building2,
  Search,
  Bell,
} from "lucide-react";
import { supervisorAPI, supplierAPI } from "../services/api";

const DEFAULT_PROJECT_STAGES = [
  "Site Clearing",
  "Foundation",
  "Boundary / Fence",
  "Structure",
  "Roofing",
  "Plumbing & Electrical",
  "Finishing",
  "Final Inspection",
];

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("sitevision_user") || "{}");
  } catch {
    return {};
  }
};

const getArrayData = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.items)) return response.items;
  return [];
};

const formatCurrency = (value) => `LKR ${Number(value || 0).toLocaleString()}`;

const formatDateTime = (value) => {
  if (!value) return "Not available";

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
};

const todayText = () => new Date().toISOString().slice(0, 10);

const parseProjectStages = (value) => {
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const parseStageMaterials = (value) => {
  if (Array.isArray(value)) return value;

  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const normalizeStageMaterial = (material) => ({
  id: material.id || material.materialId || material.material_id || "",
  stageOrder: Number(material.stageOrder || material.stage_order || 0),
  stageName: material.stageName || material.stage_name || "",
  hardwareItemId:
    material.hardwareItemId || material.hardware_item_id || material.itemId || "",
  itemName:
    material.itemName ||
    material.item_name ||
    material.itemNameSnapshot ||
    material.item_name_snapshot ||
    "",
  noMaterialRequired: Boolean(
    material.noMaterialRequired || material.no_material_required,
  ),
  quantity: material.quantity ?? "",
  unit: material.unit || "",
  description: material.description || "",
});

const normalizeHardwareItem = (item) => ({
  id: Number(item.id || item.itemId || item.item_id),
  itemName: item.itemName || item.item_name || "Hardware Item",
  category: item.category || "General",
  defaultUnit: item.defaultUnit || item.default_unit || "pcs",
  description: item.description || "",
  isNone:
    String(item.itemName || item.item_name || "").trim().toLowerCase() ===
    "none",
});

const makeMaterialRowId = () =>
  `material-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const createMaterialRow = (stageOrder, stageName = "") => ({
  rowId: makeMaterialRowId(),
  stageOrder,
  stageName,
  hardwareItemId: "",
  quantity: "",
  unit: "",
  description: "",
  searchText: "",
});

const normalizeSiteVisit = (visit) => ({
  assignmentId: visit.assignmentId || visit.assignment_id || visit.id,
  requestId: visit.requestId || visit.request_id,
  title:
    visit.title || visit.projectTitle || visit.project_title || "Site Visit",
  description: visit.description || "",
  location: visit.location || "Not specified",
  projectType:
    visit.projectType || visit.project_type || visit.type || "Not specified",
  siteSize: visit.siteSize || visit.site_size || "Not specified",
  numberOfFloors:
    visit.numberOfFloors || visit.number_of_floors || "Not specified",
  specialRequirements:
    visit.specialRequirements || visit.special_requirements || "",
  expectedStartDate:
    visit.expectedStartDate || visit.expected_start_date || "",
  requestStatus:
    visit.requestStatus || visit.request_status || visit.status || "confirmed",
  visitStatus: visit.visitStatus || visit.visit_status || "assigned",
  assignmentStatus:
    visit.assignmentStatus ||
    visit.assignment_status ||
    visit.status ||
    "assigned",
  assignedAt: visit.assignedAt || visit.assigned_at || "",
  visitedAt: visit.visitedAt || visit.visited_at || "",
  siteVisitNote: visit.siteVisitNote || visit.site_visit_note || "",
  suggestedProjectStages: parseProjectStages(
    visit.suggestedProjectStages || visit.suggested_project_stages,
  ),
  stageMaterials: parseStageMaterials(
    visit.stageMaterials || visit.stage_materials,
  ).map(normalizeStageMaterial),
  companyName:
    visit.companyName ||
    visit.company_name ||
    visit.companyOwnerName ||
    visit.company_owner_name ||
    "Construction Company",
  clientName:
    visit.clientName ||
    visit.client_name ||
    visit.fullName ||
    visit.full_name ||
    "Client",
  clientEmail: visit.clientEmail || visit.client_email || "",
  clientPhone: visit.clientPhone || visit.client_phone || "",
  raw: visit,
});

function SupervisorDashboard() {
  const user = getStoredUser();
  const supervisorName =
    user.supervisorName || user.fullName || user.full_name || "Supervisor";

  const [activeModule, setActiveModule] = useState("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [siteVisits, setSiteVisits] = useState([]);
  const [activity, setActivity] = useState({
    updates: [],
    materials: [],
    labor: [],
    safety: [],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [siteVisitReportForms, setSiteVisitReportForms] = useState({});
  const [hardwareItems, setHardwareItems] = useState([]);
  const [clientMaterialReports, setClientMaterialReports] = useState([]);
  const [supplierDeliveries, setSupplierDeliveries] = useState([]);
  const [materialShortages, setMaterialShortages] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [deliveryReviewForms, setDeliveryReviewForms] = useState({});
  const [savingDeliveryItemId, setSavingDeliveryItemId] = useState(null);
  const [selectedProgressProject, setSelectedProgressProject] = useState(null);
  const [progressForm, setProgressForm] = useState({
    projectId: "",
    progress: "",
    stage: "",
    note: "",
  });

  const [laborForm, setLaborForm] = useState({
    projectId: "",
    attendanceDate: todayText(),
    totalWorkers: "",
    presentWorkers: "",
    absentWorkers: "",
    overtimeHours: "",
    note: "",
  });

  const [materialForm, setMaterialForm] = useState({
    projectId: "",
    hardwareItemId: "",
    material: "",
    quantity: "",
    unit: "",
    note: "",
  });

  const [dailyActivityForm, setDailyActivityForm] = useState({
    projectId: "",
    title: "",
    description: "",
  });

  const [safetyForm, setSafetyForm] = useState({
    projectId: "",
    issueType: "",
    severity: "medium",
    description: "",
  });

  const loadData = async () => {
    try {
      setIsLoading(true);
      setStatus({ type: "", text: "" });

      const hardwareItemsPromise =
        typeof supervisorAPI.getHardwareItems === "function"
          ? supervisorAPI.getHardwareItems().catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] });

      const materialReportsPromise =
        typeof supplierAPI.getSupervisorMaterialReports === "function"
          ? supplierAPI
              .getSupervisorMaterialReports()
              .catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] });

      const supplierDeliveriesPromise =
        typeof supplierAPI.getSupervisorFinalOrders === "function"
          ? supplierAPI
              .getSupervisorFinalOrders()
              .catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] });

      const materialShortagesPromise =
        typeof supplierAPI.getSupervisorMaterialShortages === "function"
          ? supplierAPI
              .getSupervisorMaterialShortages()
              .catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] });

      const notificationsPromise =
        typeof supplierAPI.getUserNotifications === "function"
          ? supplierAPI.getUserNotifications().catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] });

      const [
        projectResponse,
        siteVisitResponse,
        activityResponse,
        hardwareItemsResponse,
        materialReportsResponse,
        supplierDeliveriesResponse,
        materialShortagesResponse,
        notificationsResponse,
      ] = await Promise.all([
        supervisorAPI.getSupervisorProjects(),
        supervisorAPI.getSupervisorSiteVisits(),
        supervisorAPI.getSupervisorActivity(),
        hardwareItemsPromise,
        materialReportsPromise,
        supplierDeliveriesPromise,
        materialShortagesPromise,
        notificationsPromise,
      ]);

      setProjects(getArrayData(projectResponse));
      setSiteVisits(getArrayData(siteVisitResponse).map(normalizeSiteVisit));
      setHardwareItems(
        getArrayData(hardwareItemsResponse).map(normalizeHardwareItem),
      );
      setClientMaterialReports(getArrayData(materialReportsResponse));
      setSupplierDeliveries(getArrayData(supplierDeliveriesResponse));
      setMaterialShortages(getArrayData(materialShortagesResponse));
      setNotifications(getArrayData(notificationsResponse));

      const activityData = activityResponse?.data || {};

      setActivity({
        updates: Array.isArray(activityData.updates)
          ? activityData.updates
          : [],
        materials: Array.isArray(activityData.materials)
          ? activityData.materials
          : [],
        labor: Array.isArray(activityData.labor) ? activityData.labor : [],
        safety: Array.isArray(activityData.safety) ? activityData.safety : [],
      });
    } catch (error) {
      console.error("Failed to load supervisor data:", error);
      setProjects([]);
      setSiteVisits([]);
      setHardwareItems([]);
      setClientMaterialReports([]);
      setSupplierDeliveries([]);
      setMaterialShortages([]);
      setNotifications([]);
      setActivity({ updates: [], materials: [], labor: [], safety: [] });
      setStatus({
        type: "error",
        text:
          error.message ||
          "Failed to load supervisor dashboard data. Check backend routes.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(async () => {
      if (typeof supplierAPI.getSupervisorFinalOrders !== "function") return;

      try {
        const [response, shortagesResponse, notificationsResponse] = await Promise.all([
          supplierAPI.getSupervisorFinalOrders(),
          typeof supplierAPI.getSupervisorMaterialShortages === "function"
            ? supplierAPI.getSupervisorMaterialShortages().catch(() => ({ data: [] }))
            : Promise.resolve({ data: [] }),
          typeof supplierAPI.getUserNotifications === "function"
            ? supplierAPI.getUserNotifications().catch(() => ({ data: [] }))
            : Promise.resolve({ data: [] }),
        ]);
        setSupplierDeliveries(getArrayData(response));
        setMaterialShortages(getArrayData(shortagesResponse));
        setNotifications(getArrayData(notificationsResponse));
      } catch {
        // Keep the last successful delivery data during a temporary API failure.
      }
    }, 5000);

    return () => window.clearInterval(timer);
  }, []);

  const unreadNotifications = useMemo(
    () => notifications.filter((item) => !Boolean(item.isRead ?? item.is_read)),
    [notifications],
  );

  const openNotifications = async () => {
    setShowNotifications(true);
    if (unreadNotifications.length > 0 && typeof supplierAPI.markAllNotificationsRead === "function") {
      try {
        await supplierAPI.markAllNotificationsRead();
        setNotifications((current) =>
          current.map((item) => ({ ...item, isRead: true, is_read: 1 })),
        );
      } catch {
        // Read-state update is non-blocking.
      }
    }
  };

  const summary = useMemo(
    () => ({
      siteVisits: siteVisits.length,
      projects: projects.length,
      averageProgress:
        projects.length === 0
          ? 0
          : Math.round(
              projects.reduce(
                (total, project) => total + Number(project.progress || 0),
                0,
              ) / projects.length,
            ),
      updates: activity.updates.length,
      labor: activity.labor.length,
      materials: activity.materials.length,
      safety: activity.safety.length,
      clientReports: clientMaterialReports.length,
    }),
    [projects, siteVisits, activity, clientMaterialReports],
  );

  const showSuccess = (text) => setStatus({ type: "success", text });
  const showError = (text) => setStatus({ type: "error", text });

const submitProgress = async (event) => {
    event.preventDefault();

    try {
      const laborData = {
        totalWorkers: Number(progressForm.totalWorkers || 0),
        presentWorkers: Number(progressForm.presentWorkers || 0),
        absentWorkers: Number(progressForm.absentWorkers || 0),
        overtimeHours: Number(progressForm.overtimeHours || 0),
        attendanceDate: progressForm.attendanceDate || todayText(),
        note: progressForm.laborNote || progressForm.note || "",
      };

      if (progressForm.projectId) {
        localStorage.setItem(
          `sitevision_stages_proj_${progressForm.projectId}`,
          JSON.stringify(progressForm.stageProgress || {})
        );
        localStorage.setItem(
          `sitevision_labor_proj_${progressForm.projectId}`,
          JSON.stringify(laborData)
        );
      }

      // 1. Progress + Labor ore payload-la backend-ku pogum
      await supervisorAPI.createSupervisorProgress({
        projectId: progressForm.projectId,
        progress: progressForm.progress,
        stage: progressForm.stage,
        note: progressForm.note,
        stageProgress: progressForm.stageProgress,
        labor: laborData,
      });

      // 2. Labor attendance table-kum thaniya save aagum
      if (progressForm.totalWorkers || progressForm.presentWorkers) {
        await supervisorAPI.createSupervisorLabor({
          projectId: progressForm.projectId,
          attendanceDate: progressForm.attendanceDate || todayText(),
          totalWorkers: progressForm.totalWorkers || 0,
          presentWorkers: progressForm.presentWorkers || 0,
          absentWorkers: progressForm.absentWorkers || 0,
          overtimeHours: progressForm.overtimeHours || 0,
          note: progressForm.laborNote || progressForm.note || "",
        });
      }

      setSelectedProgressProject(null);
      showSuccess("Today's progress and labor attendance saved successfully!");
      await loadData();
      setActiveModule("projects");
    } catch (error) {
      showError(error.message || "Failed to save progress update.");
    }
  };
  const submitLabor = async (event) => {
    event.preventDefault();

    try {
      await supervisorAPI.createSupervisorLabor(laborForm);
      setLaborForm({
        projectId: "",
        attendanceDate: todayText(),
        totalWorkers: "",
        presentWorkers: "",
        absentWorkers: "",
        overtimeHours: "",
        note: "",
      });
      showSuccess("Daily labor attendance saved to database.");
      await loadData();
      setActiveModule("labor");
    } catch (error) {
      showError(error.message || "Failed to save labor attendance.");
    }
  };

  const submitMaterial = async (event) => {
    event.preventDefault();

    try {
      await supervisorAPI.createSupervisorMaterial(materialForm);
      setMaterialForm({
        projectId: "",
        hardwareItemId: "",
        material: "",
        quantity: "",
        unit: "",
        note: "",
      });
      showSuccess("Material shortage request sent to the construction company.");
      await loadData();
      setActiveModule("materials");
    } catch (error) {
      showError(error.message || "Failed to save material request.");
    }
  };

  const submitSafety = async (event) => {
    event.preventDefault();

    try {
      await supervisorAPI.createSupervisorSafety(safetyForm);
      setSafetyForm({
        projectId: "",
        issueType: "",
        severity: "medium",
        description: "",
      });
      showSuccess("Safety report saved and shared with the construction company.");
      await loadData();
      setActiveModule("safety");
    } catch (error) {
      showError(error.message || "Failed to save safety report.");
    }
  };

  const submitDailyActivity = async (event) => {
    event.preventDefault();

    try {
      if (typeof supervisorAPI.createSupervisorDailyActivity !== "function") {
        throw new Error("Daily activity API is not connected.");
      }

      await supervisorAPI.createSupervisorDailyActivity(dailyActivityForm);
      setDailyActivityForm({ projectId: "", title: "", description: "" });
      showSuccess("Today's site activity was saved and shared with the construction company.");
      await loadData();
      setActiveModule("activity");
    } catch (error) {
      showError(error.message || "Failed to save daily site activity.");
    }
  };
const openProgressForProject = (project) => {
    setSelectedProgressProject(project);

    let stages = [];
    try {
      stages =
        typeof project.suggested_project_stages === "string"
          ? JSON.parse(project.suggested_project_stages)
          : project.suggested_project_stages || [];
    } catch {
      stages = [];
    }

    if (!Array.isArray(stages) || stages.length === 0) {
      stages = [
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

    let savedProgressMap = {};
    const localKey = `sitevision_stages_proj_${project.id}`;

    try {
      const cached = localStorage.getItem(localKey);
      if (cached) {
        savedProgressMap = JSON.parse(cached);
      } else if (project.latest_progress_payload) {
        const parsed = JSON.parse(project.latest_progress_payload);
        if (parsed?.stageProgress) {
          savedProgressMap = parsed.stageProgress;
        }
      }
    } catch {
      savedProgressMap = {};
    }

    const initialStagesProgress = {};
    stages.forEach((stageName) => {
      initialStagesProgress[stageName] = Number(savedProgressMap[stageName] || 0);
    });

    setProgressForm({
      projectId: String(project.id || ""),
      stagesList: stages,
      stageProgress: initialStagesProgress,
      progress: String(project.progress ?? 0),
      stage: project.currentStage || project.stage || stages[0],
      note: "",
      // In-built Labour Attendance Fields:
      attendanceDate: todayText(),
      totalWorkers: "",
      presentWorkers: "",
      absentWorkers: "",
      overtimeHours: "",
      laborNote: "",
    });
  };
  const updateSiteVisitReportForm = (assignmentId, field, value) => {
    setSiteVisitReportForms((prev) => ({
      ...prev,
      [assignmentId]: {
        ...(prev[assignmentId] || {}),
        [field]: value,
      },
    }));
  };

  const getHardwareItemById = (itemId) =>
    hardwareItems.find((item) => String(item.id) === String(itemId));

  const getSiteVisitStages = (assignmentId) => {
    const form = siteVisitReportForms[assignmentId] || {};

    return form.projectStages && form.projectStages.length > 0
      ? form.projectStages
      : DEFAULT_PROJECT_STAGES;
  };

  const getStageMaterials = (assignmentId, stageIndex, stageName) => {
    const form = siteVisitReportForms[assignmentId] || {};
    const rows = Array.isArray(form.stageMaterials) ? form.stageMaterials : [];
    const rowsForStage = rows.filter(
      (row) => Number(row.stageOrder) === stageIndex + 1,
    );

    return rowsForStage.length > 0
      ? rowsForStage
      : [createMaterialRow(stageIndex + 1, stageName)];
  };

  const updateSiteVisitStage = (assignmentId, index, value) => {
    const currentStages = getSiteVisitStages(assignmentId);

    const nextStages = currentStages.map((stage, currentIndex) =>
      currentIndex === index ? value : stage,
    );

    setSiteVisitReportForms((prev) => {
      const currentForm = prev[assignmentId] || {};
      const currentMaterials = Array.isArray(currentForm.stageMaterials)
        ? currentForm.stageMaterials
        : [];

      return {
        ...prev,
        [assignmentId]: {
          ...currentForm,
          projectStages: nextStages,
          stageMaterials: currentMaterials.map((row) =>
            Number(row.stageOrder) === index + 1
              ? { ...row, stageName: value }
              : row,
          ),
        },
      };
    });
  };

  const addSiteVisitStage = (assignmentId) => {
    const currentStages = getSiteVisitStages(assignmentId);

    updateSiteVisitReportForm(assignmentId, "projectStages", [
      ...currentStages,
      "",
    ]);
  };

  const removeSiteVisitStage = (assignmentId, index) => {
    const currentStages = getSiteVisitStages(assignmentId);

    const nextStages = currentStages.filter(
      (_stage, currentIndex) => currentIndex !== index,
    );

    setSiteVisitReportForms((prev) => {
      const currentForm = prev[assignmentId] || {};
      const currentMaterials = Array.isArray(currentForm.stageMaterials)
        ? currentForm.stageMaterials
        : [];

      return {
        ...prev,
        [assignmentId]: {
          ...currentForm,
          projectStages: nextStages,
          stageMaterials: currentMaterials
            .filter((row) => Number(row.stageOrder) !== index + 1)
            .map((row) => {
              const oldOrder = Number(row.stageOrder);
              return oldOrder > index + 1
                ? { ...row, stageOrder: oldOrder - 1 }
                : row;
            }),
        },
      };
    });
  };

  const updateSiteVisitStageMaterial = (
    assignmentId,
    stageIndex,
    stageName,
    rowId,
    field,
    value,
  ) => {
    setSiteVisitReportForms((prev) => {
      const currentForm = prev[assignmentId] || {};
      const currentMaterials = Array.isArray(currentForm.stageMaterials)
        ? currentForm.stageMaterials
        : [];

      const stageOrder = stageIndex + 1;
      const existingRow = currentMaterials.find((row) => row.rowId === rowId);
      const baseRow =
        existingRow || createMaterialRow(stageOrder, stageName || "");

      let nextRow = {
        ...baseRow,
        stageOrder,
        stageName,
      };

      if (field === "selectedHardwareItem") {
        const selectedItem = value;

        nextRow = {
          ...nextRow,
          hardwareItemId: selectedItem?.id || "",
          searchText: selectedItem
            ? `${selectedItem.itemName} (${selectedItem.category})`
            : "",
          unit: selectedItem?.defaultUnit || "",
          quantity: selectedItem?.isNone ? "" : nextRow.quantity,
          description: nextRow.description || "",
        };
      } else {
        nextRow = {
          ...nextRow,
          [field]: value,
        };

        if (field === "hardwareItemId") {
          const selectedItem = getHardwareItemById(value);

          nextRow = {
            ...nextRow,
            unit: selectedItem?.defaultUnit || "",
            quantity: selectedItem?.isNone ? "" : nextRow.quantity,
            description: nextRow.description || "",
          };
        }
      }

      const hasExistingRow = currentMaterials.some(
        (row) => row.rowId === rowId,
      );

      return {
        ...prev,
        [assignmentId]: {
          ...currentForm,
          stageMaterials: hasExistingRow
            ? currentMaterials.map((row) =>
                row.rowId === rowId ? nextRow : row,
              )
            : [...currentMaterials, nextRow],
        },
      };
    });
  };

  const addSiteVisitStageMaterial = (assignmentId, stageIndex, stageName) => {
    setSiteVisitReportForms((prev) => {
      const currentForm = prev[assignmentId] || {};
      const currentMaterials = Array.isArray(currentForm.stageMaterials)
        ? currentForm.stageMaterials
        : [];

      return {
        ...prev,
        [assignmentId]: {
          ...currentForm,
          stageMaterials: [
            ...currentMaterials,
            createMaterialRow(stageIndex + 1, stageName || ""),
          ],
        },
      };
    });
  };

  const removeSiteVisitStageMaterial = (assignmentId, rowId) => {
    setSiteVisitReportForms((prev) => {
      const currentForm = prev[assignmentId] || {};
      const currentMaterials = Array.isArray(currentForm.stageMaterials)
        ? currentForm.stageMaterials
        : [];

      return {
        ...prev,
        [assignmentId]: {
          ...currentForm,
          stageMaterials: currentMaterials.filter((row) => row.rowId !== rowId),
        },
      };
    });
  };

  const buildStageMaterialsPayload = (assignmentId, projectStages, form) => {
    if (hardwareItems.length === 0) {
      throw new Error(
        "Hardware item list is empty. Please refresh and check the hardware-items API.",
      );
    }

    const rawRows = Array.isArray(form.stageMaterials)
      ? form.stageMaterials
      : [];

    const resolveHardwareItem = (row) => {
      const directItem = getHardwareItemById(row.hardwareItemId);
      if (directItem) return directItem;

      const typedValue = String(row.searchText || "").trim().toLowerCase();
      if (!typedValue) return null;

      return (
        hardwareItems.find(
          (item) =>
            `${item.itemName} (${item.category})`.toLowerCase() === typedValue ||
            item.itemName.toLowerCase() === typedValue,
        ) || null
      );
    };

    const stageMaterials = [];

    projectStages.forEach((stageName, index) => {
      const stageOrder = index + 1;
      const rowsForStage = rawRows
        .filter((row) => Number(row.stageOrder) === stageOrder)
        .map((row) => ({ ...row, resolvedItem: resolveHardwareItem(row) }))
        .filter((row) => row.resolvedItem);

      if (rowsForStage.length === 0) {
        throw new Error(
          `Please select at least one material item for stage: ${stageName}. Select None if no material is required.`,
        );
      }

      const noneRows = rowsForStage.filter((row) => row.resolvedItem?.isNone);

      if (noneRows.length > 0 && rowsForStage.length > 1) {
        throw new Error(
          `Stage ${stageName} has None selected. Remove other material rows or remove None.`,
        );
      }

      rowsForStage.forEach((row) => {
        const item = row.resolvedItem;

        if (!item) {
          throw new Error(`Invalid material item selected for ${stageName}.`);
        }

        const description = String(row.description || "").trim();

        if (item.isNone) {
          if (!description) {
            throw new Error(
              `Description is required for stage ${stageName} when material is None.`,
            );
          }

          stageMaterials.push({
            stageOrder,
            stageName,
            hardwareItemId: item.id,
            quantity: null,
            unit: "none",
            description,
          });

          return;
        }

        const quantity = Number(row.quantity || 0);

        if (!quantity || quantity <= 0) {
          throw new Error(
            `Quantity is required for ${item.itemName} in stage: ${stageName}.`,
          );
        }

        stageMaterials.push({
          stageOrder,
          stageName,
          hardwareItemId: item.id,
          quantity,
          unit: row.unit || item.defaultUnit || "pcs",
          description,
        });
      });
    });

    return stageMaterials;
  };

  const submitSiteVisitReport = async (event, visit) => {
    event.preventDefault();

    const assignmentId = visit.assignmentId || visit.id;

    if (!assignmentId) {
      showError("Site visit assignment ID is missing.");
      return;
    }

    const form = siteVisitReportForms[assignmentId] || {};

    try {
      const projectStages = getSiteVisitStages(assignmentId)
        .map((stage) => String(stage || "").trim())
        .filter(Boolean);

      if (projectStages.length === 0) {
        showError("Please add at least one construction stage.");
        return;
      }

      const stageMaterials = buildStageMaterialsPayload(
        assignmentId,
        projectStages,
        form,
      );

      await supervisorAPI.completeSiteVisit(assignmentId, {
        siteCondition: form.siteCondition || "",
        roadAccess: form.roadAccess || "",
        waterAvailability: form.waterAvailability || "",
        electricityAvailability: form.electricityAvailability || "",
        landSizeConfirmation: form.landSizeConfirmation || "",
        groundCondition: form.groundCondition || "",
        constructionDifficulty: form.constructionDifficulty || "",
        suggestedMaterials: form.suggestedMaterials || "",
        specialNotes: form.specialNotes || "",
        siteVisitNote: form.siteVisitNote || "",
        projectStages,
        stageMaterials,
      });

      setSiteVisitReportForms((prev) => ({
        ...prev,
        [assignmentId]: {},
      }));

      showSuccess("Site visit report with stage materials submitted successfully.");
      await loadData();
      setActiveModule("siteVisits");
    } catch (error) {
      showError(error.message || "Failed to submit site visit report.");
    }
  };

  const updateDeliveryReviewForm = (itemId, field, value) => {
    setDeliveryReviewForms((current) => ({
      ...current,
      [itemId]: {
        ...(current[itemId] || {}),
        [field]: value,
      },
    }));
  };

  const submitDeliveryReview = async (orderItem, action) => {
    const itemId = Number(orderItem.id);
    const totalQuantity =
      Number(orderItem.orderedNowQuantity || 0) +
      Number(orderItem.orderedLaterQuantity || 0);
    const form = deliveryReviewForms[itemId] || {};
    const receivedQuantity =
      form.receivedQuantity === undefined || form.receivedQuantity === ""
        ? totalQuantity
        : Number(form.receivedQuantity);

    if (action === "issue_reported" && !String(form.note || "").trim()) {
      showError("Enter an issue description before reporting the delivery problem.");
      return;
    }

    try {
      setSavingDeliveryItemId(itemId);

      await supplierAPI.confirmSupervisorFinalOrderItem(itemId, {
        action,
        receivedQuantity,
        note: String(form.note || "").trim(),
        issueNote: action === "issue_reported" ? String(form.note || "").trim() : "",
      });

      showSuccess(
        action === "confirmed"
          ? "Material delivery confirmed successfully."
          : "Material delivery issue reported successfully.",
      );

      const response = await supplierAPI.getSupervisorFinalOrders();
      setSupplierDeliveries(getArrayData(response));
    } catch (error) {
      showError(error.message || "Failed to save material delivery review.");
    } finally {
      setSavingDeliveryItemId(null);
    }
  };

  const confirmAllOrderItems = async (order) => {
    const pendingItems = (order.items || []).filter(
      (item) =>
        item.status === "delivered" &&
        !["confirmed", "issue_reported"].includes(
          String(item.supervisorConfirmationStatus || "").toLowerCase(),
        ),
    );

    if (pendingItems.length === 0) return;

    try {
      setIsLoading(true);
      setStatus({ type: "", text: "" });

      for (const item of pendingItems) {
        const totalQuantity =
          Number(item.orderedNowQuantity || 0) +
          Number(item.orderedLaterQuantity || 0);

        await supplierAPI.confirmSupervisorFinalOrderItem(item.id, {
          action: "confirmed",
          receivedQuantity: totalQuantity,
          note: "Bulk verified and confirmed by supervisor",
          issueNote: "",
        });
      }

      showSuccess(`All delivered items for Order #${order.id} confirmed successfully!`);
      const response = await supplierAPI.getSupervisorFinalOrders();
      setSupplierDeliveries(getArrayData(response));
    } catch (error) {
      showError(error.message || "Failed to bulk confirm order items.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("sitevision_token");
    localStorage.removeItem("sitevision_user");
    window.location.href = "/signup";
  };

  const sidebarItems = [
    ["dashboard", "Supervisor Dashboard", LayoutDashboard],
    ["siteVisits", "Site Visits", MapPin],
    ["projects", "My Projects", Hammer],
    
    ["materials", "Material Requests", PackageCheck],
    ["clientReports", "Client Material Reports", ClipboardList],
    ["deliveries", "Supplier Deliveries", PackageCheck],
    ["safety", "Safety Reports", ShieldCheck],
    ["activity", "My Activity", ClipboardList],
    ["issues", "Support & Issues", AlertCircle],
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#070A0F] px-3 py-4 text-white sm:px-4 sm:py-5 lg:px-5 lg:py-6">
      <div className="mx-auto w-full max-w-[1500px]">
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
                  <UserCheck size={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-extrabold text-white">
                    {supervisorName}
                  </h2>
                  <p className="text-xs text-slate-400">Supervisor Workspace</p>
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
              className="mt-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left text-sm font-extrabold text-red-300 transition hover:bg-red-500 hover:text-white"
            >
              <LogOut size={18} className="mr-2 inline" />
              Logout
            </button>
          </aside>

          <main className="min-w-0 space-y-4 sm:space-y-5 lg:space-y-6">
            <section className="flex items-center justify-between rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-3 shadow-xl shadow-black/20 xl:hidden">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                aria-label="Open navigation menu"
              >
                <Menu size={20} />
              </button>

              <div className="min-w-0 flex-1 px-3">
                <p className="truncate text-sm font-extrabold text-white">Supervisor Workspace</p>
                <p className="truncate text-xs text-slate-500">{supervisorName}</p>
              </div>

              <button
                type="button"
                onClick={openNotifications}
                className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-800 text-slate-300 transition hover:border-amber-500 hover:text-amber-400"
                aria-label="Open delivery alerts"
              >
                <Bell size={19} />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-black text-white">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>
            </section>

            <section className="rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6 lg:p-7">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400 sm:text-sm sm:tracking-[0.3em]">
                SiteVision Supervisor
              </p>
              <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-3xl lg:text-4xl">
                Welcome, {supervisorName} 👋
              </h1>
              <p className="mt-3 max-w-4xl text-slate-400">
                View your assigned site visits before project quotation, and
                manage active project updates after the client accepts the
                quotation.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={loadData}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-2 text-sm font-bold text-amber-400 transition hover:border-amber-500 sm:w-auto"
                >
                  <RefreshCcw size={16} />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={openNotifications}
                  className="relative inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-700 px-4 py-2 text-sm font-bold text-slate-300 transition hover:border-amber-500 hover:text-amber-300 sm:w-auto"
                >
                  <Bell size={16} />
                  Delivery Alerts
                  {unreadNotifications.length > 0 && (
                    <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-black text-white">
                      {unreadNotifications.length}
                    </span>
                  )}
                </button>
              </div>
            </section>

            {status.text && (
              <div
                className={`rounded-2xl border p-4 text-sm font-bold ${
                  status.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-300"
                }`}
              >
                {status.text}
              </div>
            )}

            {showNotifications && (
              <div
                className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setShowNotifications(false);
                }}
              >
                <div className="w-full max-w-2xl overflow-hidden rounded-[1.5rem] border border-slate-700 bg-[#070A0F] shadow-2xl sm:rounded-[2rem]">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-4 sm:items-center sm:p-5">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">Project Delivery Alerts</p>
                      <h3 className="mt-1 text-2xl font-black text-white">Notifications</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowNotifications(false)}
                      className="rounded-xl border border-slate-700 px-3 py-2 text-sm font-bold text-slate-300 hover:border-amber-500 hover:text-amber-300"
                    >
                      Close
                    </button>
                  </div>
                  <div className="max-h-[70vh] space-y-3 overflow-y-auto p-3 sm:max-h-[65vh] sm:p-5">
                    {notifications.length === 0 ? (
                      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-5 text-sm text-slate-400">
                        No delivery notifications yet.
                      </div>
                    ) : (
                      notifications.map((notification) => (
                        <button
                          key={notification.id}
                          type="button"
                          onClick={() => {
                            if (notification.orderId || notification.order_id) setActiveModule("deliveries");
                            setShowNotifications(false);
                          }}
                          className="w-full rounded-2xl border border-slate-800 bg-slate-950/70 p-4 text-left transition hover:border-amber-500/50"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-extrabold text-white">{notification.title || "Project Update"}</p>
                              <p className="mt-1 text-sm leading-6 text-slate-300">{notification.message || "A delivery update is available."}</p>
                              {(notification.projectTitle || notification.project_title) && (
                                <p className="mt-2 text-xs font-bold text-amber-300">
                                  Project: {notification.projectTitle || notification.project_title}
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeModule === "dashboard" && (
              <DashboardPanel summary={summary} isLoading={isLoading} />
            )}

            {activeModule === "siteVisits" && (
              <SiteVisitsPanel
                siteVisits={siteVisits}
                isLoading={isLoading}
                reportForms={siteVisitReportForms}
                updateReportForm={updateSiteVisitReportForm}
                submitReport={submitSiteVisitReport}
                getStages={getSiteVisitStages}
                updateStage={updateSiteVisitStage}
                addStage={addSiteVisitStage}
                removeStage={removeSiteVisitStage}
                hardwareItems={hardwareItems}
                getStageMaterials={getStageMaterials}
                updateStageMaterial={updateSiteVisitStageMaterial}
                addStageMaterial={addSiteVisitStageMaterial}
                removeStageMaterial={removeSiteVisitStageMaterial}
              />
            )}

            {activeModule === "projects" && (
              <ProjectsPanel
                projects={projects}
                isLoading={isLoading}
                openProgress={openProgressForProject}
              />
            )}



            {activeModule === "materials" && (
              <MaterialForm
                projects={projects}
                hardwareItems={hardwareItems}
                form={materialForm}
                setForm={setMaterialForm}
                submit={submitMaterial}
              />
            )}

            {activeModule === "clientReports" && (
              <ClientMaterialReportsPanel
                reports={clientMaterialReports}
                isLoading={isLoading}
              />
            )}

            {activeModule === "deliveries" && (
              <SupervisorSupplierDeliveriesPanel
                orders={supplierDeliveries}
                shortages={materialShortages}
                forms={deliveryReviewForms}
                updateForm={updateDeliveryReviewForm}
                submitReview={submitDeliveryReview}
                confirmAllOrderItems={confirmAllOrderItems}
                savingItemId={savingDeliveryItemId}
                refresh={loadData}
              />
            )}

            {activeModule === "safety" && (
              <SafetyForm
                projects={projects}
                form={safetyForm}
                setForm={setSafetyForm}
                submit={submitSafety}
              />
            )}

            {activeModule === "activity" && (
              <ActivityPanel
                activity={activity}
                projects={projects}
                form={dailyActivityForm}
                setForm={setDailyActivityForm}
                submit={submitDailyActivity}
              />
            )}
            {/* <-- Indha condition-ah add pannunga */}
            {activeModule === "issues" && (
              <SupervisorIssuesPanel />
            )}
            

{selectedProgressProject && (
              <div
                className="fixed inset-0 z-[160] flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-4"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    setSelectedProgressProject(null);
                  }
                }}
              >
                <div className="custom-dark-scrollbar max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-[1.5rem] border border-slate-700 bg-[#070A0F] p-4 shadow-2xl sm:max-h-[90vh] sm:rounded-[2rem] sm:p-6">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                      Daily Site Update
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedProgressProject(null)}
                      className="rounded-xl border border-slate-700 p-2 text-slate-300 transition hover:border-red-500 hover:text-red-300"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <ProgressForm
                    projects={[selectedProgressProject]}
                    form={progressForm}
                    setForm={setProgressForm}
                    submit={submitProgress}
                    lockedProject
                  />
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </main>
  );
}

function SupervisorSupplierDeliveriesPanel({
  orders = [],
  shortages = [],
  forms = {},
  updateForm,
  submitReview,
  confirmAllOrderItems,
  savingItemId,
  refresh,
}) {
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
    if (status === "confirmed") {
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    }
    if (status === "issue_reported" || status === "cancelled") {
      return "border-red-500/30 bg-red-500/10 text-red-300";
    }
    if (["delivered", "delivering", "pending_confirmation"].includes(status)) {
      return "border-blue-500/30 bg-blue-500/10 text-blue-300";
    }
    return "border-amber-500/30 bg-amber-500/10 text-amber-300";
  };

  return (
    <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
            Supplier Deliveries Requiring Site Verification
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Supplier updates refresh automatically. Confirm only after checking the delivered materials at the site.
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

      <SupervisorShortageDeliveries
        shortages={shortages}
        refresh={refresh}
      />

      <div className="mt-6 border-t border-slate-800 pt-6">
        <h3 className="text-lg font-extrabold text-white">Final Supplier Orders</h3>
        <p className="mt-1 text-sm text-slate-500">
          Verify materials delivered from the approved pre-construction supplier orders.
        </p>
      </div>

      {orders.length === 0 ? (
        <StateCard text="No final supplier order deliveries are assigned to your projects yet." />
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const hasPendingDeliveries = (order.items || []).some(
              (item) =>
                item.status === "delivered" &&
                !["confirmed", "issue_reported"].includes(
                  String(item.supervisorConfirmationStatus || "").toLowerCase(),
                ),
            );

            return (
              <article
                key={order.id}
                className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] sm:rounded-3xl"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-center">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                      Order #{order.id} • {order.projectTitle || "Construction Project"}
                    </p>
                    <h3 className="mt-2 text-xl font-extrabold text-white">
                      {order.supplierName || "Supplier"}
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      Company: {order.companyName || "Construction Company"} • Client: {order.clientName || "Client"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {hasPendingDeliveries && (
                      <button
                        type="button"
                        onClick={() => confirmAllOrderItems(order)}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-extrabold text-black transition hover:bg-emerald-400"
                      >
                        <CheckCircle2 size={16} />
                        Verify & Confirm All Delivered Items
                      </button>
                    )}
                    <span className={`w-fit rounded-full border px-3 py-1 text-xs font-extrabold ${badgeClass(order.status)}`}>
                      {label(order.status)}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 p-3 sm:p-5">
                  {(order.items || []).map((item) => {
                    const totalQuantity =
                      Number(item.orderedNowQuantity || 0) +
                      Number(item.orderedLaterQuantity || 0);
                    const form = forms[item.id] || {};
                    const confirmationStatus =
                      item.supervisorConfirmationStatus ||
                      (item.status === "delivered"
                        ? "pending_confirmation"
                        : "waiting_for_delivery");
                    const canReview =
                      item.status === "delivered" &&
                      !["confirmed", "issue_reported"].includes(confirmationStatus);
                    const isSaving = Number(savingItemId) === Number(item.id);

                    return (
                      <div
                        key={item.id}
                        className="min-w-0 rounded-2xl border border-slate-800 bg-slate-950/60 p-3 sm:p-4"
                      >
                        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr_0.8fr]">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-400">
                              {item.stageName || "Project Stage"}
                            </p>
                            <p className="mt-1 text-lg font-extrabold text-white">
                              {item.itemName}
                            </p>
                            <p className="mt-2 text-sm text-slate-400">
                              Ordered: {totalQuantity} {item.unit || ""}
                            </p>
                            {item.deliveryNote && (
                              <p className="mt-2 text-sm text-slate-400">
                                Supplier note: {item.deliveryNote}
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">Supplier status</p>
                            <span className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(item.status)}`}>
                              {label(item.status)}
                            </span>
                            <p className="mt-3 text-xs text-slate-500">
                              Delivery: {formatDate(item.deliveryDate)}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500">Your verification</p>
                            <span className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold ${badgeClass(confirmationStatus)}`}>
                              {label(confirmationStatus)}
                            </span>
                            {item.supervisorConfirmedQuantity !== null && item.supervisorConfirmedQuantity !== undefined && (
                              <p className="mt-3 text-xs text-slate-400">
                                Received: {item.supervisorConfirmedQuantity} {item.unit || ""}
                              </p>
                            )}
                            {(item.supervisorConfirmationNote || item.supervisorIssueNote) && (
                              <p className="mt-2 text-xs text-slate-400">
                                {item.supervisorConfirmationNote || item.supervisorIssueNote}
                              </p>
                            )}
                          </div>
                        </div>

                        {canReview && (
                          <div className="mt-4 grid min-w-0 gap-3 border-t border-slate-800 pt-4 md:grid-cols-2 lg:grid-cols-[0.5fr_1fr_auto]">
                            <div>
                              <label className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
                                Received Quantity
                              </label>
                              <input
                                type="number"
                                min="0"
                                max={totalQuantity}
                                step="0.01"
                                value={
                                  form.receivedQuantity === undefined
                                    ? totalQuantity
                                    : form.receivedQuantity
                                }
                                onChange={(event) =>
                                  updateForm(item.id, "receivedQuantity", event.target.value)
                                }
                                className="mt-2 w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500"
                              />
                            </div>
                            <div>
                              <label className="text-xs font-bold uppercase tracking-[0.15em] text-slate-500">
                                Confirmation or Issue Note
                              </label>
                              <input
                                type="text"
                                value={form.note || ""}
                                onChange={(event) =>
                                  updateForm(item.id, "note", event.target.value)
                                }
                                placeholder="Condition, shortage, damage, or verification note"
                                className="mt-2 w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500"
                              />
                            </div>
                            <div className="flex flex-col justify-end gap-2 min-[420px]:flex-row md:col-span-2 lg:col-span-1 lg:flex-col">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => submitReview(item, "confirmed")}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-black transition hover:bg-emerald-400 disabled:opacity-60"
                              >
                                <CheckCircle2 size={17} />
                                Confirm Materials
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => submitReview(item, "issue_reported")}
                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-extrabold text-red-300 transition hover:bg-red-500 hover:text-white disabled:opacity-60"
                              >
                                <AlertTriangle size={17} />
                                Report Issue
                              </button>
                            </div>
                          </div>
                        )}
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
  );
}

function SupervisorShortageDeliveries({ shortages = [], refresh }) {
  const [forms, setForms] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const deliveredShortages = shortages.filter((item) =>
    ["delivering", "pending_confirmation", "issue_reported", "verified"].includes(
      String(item.status || "").toLowerCase(),
    ),
  );

  const updateForm = (id, field, value) =>
    setForms((previous) => ({
      ...previous,
      [id]: { ...(previous[id] || {}), [field]: value },
    }));

  const submitReview = async (shortage, action) => {
    const form = forms[shortage.id] || {};
    const expected = Number(shortage.requestedQuantity || 0);
    const received =
      form.receivedQuantity === undefined || form.receivedQuantity === ""
        ? expected
        : Number(form.receivedQuantity);

    if (action === "issue_reported" && !String(form.note || "").trim()) {
      setMessage({
        type: "error",
        text: "Enter the delivery issue before reporting it.",
      });
      return;
    }

    try {
      setSavingId(shortage.id);
      setMessage({ type: "", text: "" });

      await supplierAPI.confirmSupervisorMaterialShortage(shortage.id, {
        action,
        receivedQuantity: received,
        note: String(form.note || "").trim(),
      });

      setMessage({
        type: "success",
        text:
          action === "confirmed"
            ? "Shortage material delivery received and verified."
            : "Shortage material delivery issue reported.",
      });

      await refresh();
    } catch (error) {
      setMessage({
        type: "error",
        text: error.message || "Failed to verify shortage material delivery.",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mt-6 rounded-3xl border border-amber-500/20 bg-amber-500/[0.04] p-5">
      <div className="mb-4">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
          During Construction
        </p>
        <h3 className="mt-1 text-xl font-extrabold text-white">
          Material Shortage Deliveries
        </h3>
        <p className="mt-1 text-sm text-slate-400">
          Shortage materials requested during the project appear here after the company sends them to a supplier.
        </p>
      </div>

      {message.text && (
        <div
          className={`mb-4 rounded-xl border p-3 text-sm font-bold ${
            message.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {deliveredShortages.length === 0 ? (
        <p className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-500">
          No shortage material delivery requires site verification yet.
        </p>
      ) : (
        <div className="space-y-4">
          {deliveredShortages.map((shortage) => {
            const status = String(shortage.status || "").toLowerCase();
            const canReview = status === "pending_confirmation";
            const form = forms[shortage.id] || {};
            const expected = Number(shortage.requestedQuantity || 0);

            return (
              <div
                key={shortage.id}
                className="rounded-2xl border border-slate-800 bg-[#070A0F] p-4"
              >
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                      {shortage.projectTitle || "Project"}
                    </p>
                    <h4 className="mt-1 text-lg font-extrabold text-white">
                      {shortage.materialName || shortage.material}
                    </h4>
                    <p className="mt-1 text-sm text-slate-400">
                      Supplier: {shortage.supplierName || "Supplier"} · Requested:{" "}
                      {expected} {shortage.unit || ""}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-bold ${
                    status === "verified"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : status === "issue_reported"
                        ? "border-red-500/30 bg-red-500/10 text-red-300"
                        : "border-blue-500/30 bg-blue-500/10 text-blue-300"
                  }`}>
                    {status.replaceAll("_", " ")}
                  </span>
                </div>

                {canReview && (
                  <div className="mt-4 grid min-w-0 gap-3 border-t border-slate-800 pt-4 md:grid-cols-2 lg:grid-cols-[0.5fr_1fr_auto]">
                    <input
                      type="number"
                      min="0"
                      max={expected || undefined}
                      step="0.01"
                      value={
                        form.receivedQuantity === undefined
                          ? expected
                          : form.receivedQuantity
                      }
                      onChange={(event) =>
                        updateForm(shortage.id, "receivedQuantity", event.target.value)
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                      placeholder="Received quantity"
                    />
                    <input
                      type="text"
                      value={form.note || ""}
                      onChange={(event) =>
                        updateForm(shortage.id, "note", event.target.value)
                      }
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                      placeholder="Verification or issue note"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={Number(savingId) === Number(shortage.id)}
                        onClick={() => submitReview(shortage, "confirmed")}
                        className="rounded-xl bg-emerald-500 px-4 py-3 text-sm font-extrabold text-black disabled:opacity-50"
                      >
                        Received & Verified
                      </button>
                      <button
                        type="button"
                        disabled={Number(savingId) === Number(shortage.id)}
                        onClick={() => submitReview(shortage, "issue_reported")}
                        className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-extrabold text-red-300 disabled:opacity-50"
                      >
                        Report Issue
                      </button>
                    </div>
                  </div>
                )}

                {status === "verified" && (
                  <p className="mt-3 text-sm font-bold text-emerald-400">
                    Received and verified at site.
                  </p>
                )}
                {status === "issue_reported" && (
                  <p className="mt-3 text-sm font-bold text-red-300">
                    Issue: {shortage.supervisorIssueNote || "Delivery issue reported"}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DashboardPanel({ summary, isLoading }) {
  const cards = [
    [
      "Assigned Projects",
      summary.projects,
      Hammer,
      "Active projects assigned by company",
    ],
    [
      "Average Progress",
      `${summary.averageProgress}%`,
      ClipboardCheck,
      "Across active assigned projects",
    ],
    ["Progress Updates", summary.updates, ClipboardList, "Saved site updates"],
    ["Labor Records", summary.labor, UserCheck, "Attendance entries"],
    [
      "Material Requests",
      summary.materials,
      PackageCheck,
      "Requested materials",
    ],
    [
      "Safety Reports",
      summary.safety,
      AlertTriangle,
      "Safety and quality issues",
    ],
    [
      "Client Material Reports",
      summary.clientReports,
      ClipboardList,
      "Reports shared by the construction company",
    ],
  ];

  return (
    <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map(([title, value, Icon, description]) => (
        <div
          key={title}
          className="rounded-3xl border border-slate-800 bg-slate-950/70 p-5 shadow-xl shadow-black/20"
        >
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
            <Icon size={23} />
          </div>
          <p className="text-sm font-semibold text-slate-400">{title}</p>
          <h2 className="mt-2 text-3xl font-extrabold text-white">
            {isLoading ? "..." : value}
          </h2>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>
      ))}
    </section>
  );
}

function SiteVisitsPanel(props) {
  const { siteVisits = [], isLoading } = props;
  const [selectedVisit, setSelectedVisit] = useState(null);

  if (isLoading) {
    return <StateCard text="Loading assigned site visits..." />;
  }

  if (siteVisits.length === 0) {
    return <StateCard text="No assigned site visits found yet." />;
  }

  const groups = Array.from(
    siteVisits.reduce((map, visit) => {
      const key = String(visit.requestId || visit.projectRequestId || visit.id);
      map.set(key, [...(map.get(key) || []), visit]);
      return map;
    }, new Map()),
  ).map(([key, records]) => ({
    key,
    records,
    visit: records[records.length - 1],
  }));

  return (
    <>
      <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="mb-6">
          <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
            Assigned Site Visits
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Site visits are stored project-wise. Click a project card to view
            the request, complete the site inspection form, or review the saved report.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {groups.map(({ key, records, visit }) => {
            const isVisited =
              String(visit.assignmentStatus || "").toLowerCase() === "visited" ||
              Boolean(visit.visitedAt);

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedVisit(visit)}
                className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                      Project Request #{visit.requestId || key}
                    </p>
                    <h3 className="mt-2 text-xl font-extrabold text-white">
                      {visit.title || "Construction Project"}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-extrabold uppercase ${
                      isVisited
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {isVisited ? "Visited" : "Assigned"}
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-400">
                  <p>
                    Client:{" "}
                    <span className="font-bold text-white">{visit.clientName}</span>
                  </p>
                  <p>
                    Location:{" "}
                    <span className="font-bold text-white">{visit.location}</span>
                  </p>
                  <p>
                    Type:{" "}
                    <span className="font-bold text-white">{visit.projectType}</span>
                  </p>
                  <p>
                    Records:{" "}
                    <span className="font-bold text-white">{records.length}</span>
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300">
                  <span>{isVisited ? "View Site Visit Report" : "Open Site Visit"}</span>
                  <span className="transition group-hover:translate-x-1">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedVisit && (
        <div
          className="fixed inset-0 z-[170] overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedVisit(null);
          }}
        >
          <div className="mx-auto my-6 max-w-6xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedVisit(null)}
                className="rounded-xl border border-slate-700 bg-[#070A0F] p-3 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <X size={18} />
              </button>
            </div>
            <SiteVisitDetailsPanel
              {...props}
              siteVisits={[selectedVisit]}
              isLoading={false}
            />
          </div>
        </div>
      )}
    </>
  );
}

function SiteVisitDetailsPanel({
  siteVisits,
  isLoading,
  reportForms = {},
  updateReportForm,
  submitReport,
  getStages,
  updateStage,
  addStage,
  removeStage,
  hardwareItems = [],
  getStageMaterials,
  updateStageMaterial,
  addStageMaterial,
  removeStageMaterial,
}) {
  if (isLoading) {
    return <StateCard text="Loading assigned site visits..." />;
  }

  if (siteVisits.length === 0) {
    return <StateCard text="No assigned site visits found yet." />;
  }

  return (
    <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
          Assigned Site Visits
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          These are confirmed client requests assigned for physical land/site
          inspection before quotation.
        </p>
      </div>

      <div className="grid gap-6">
        {siteVisits.map((visit) => {
          const assignmentId = visit.assignmentId || visit.id;
          const form = reportForms[assignmentId] || {};
          const stages = getStages(assignmentId);
          const isVisited =
            String(visit.assignmentStatus || "").toLowerCase() === "visited" ||
            Boolean(visit.visitedAt);

          return (
            <div
              key={assignmentId || visit.requestId}
              className="overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1120] p-5 shadow-xl shadow-black/20"
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-amber-400">
                    Client: {visit.clientName}
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold text-white">
                    {visit.title}
                  </h3>
                </div>

                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] ${
                    isVisited
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {isVisited ? "Visited" : "Site Visit"}
                </span>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <InfoLine
                  icon={MapPin}
                  label="Location"
                  value={visit.location}
                />
                <InfoLine
                  icon={Building2}
                  label="Type"
                  value={visit.projectType}
                />
                <InfoLine
                  icon={Ruler}
                  label="Site Size"
                  value={visit.siteSize}
                />
                <InfoLine
                  icon={Home}
                  label="Floors"
                  value={visit.numberOfFloors}
                />
              </div>

              <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <p className="text-sm font-bold text-slate-300">Description</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {visit.description || "No description provided."}
                </p>
              </div>

              {visit.specialRequirements && (
                <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
                  <p className="text-sm font-bold text-amber-400">
                    Special Requirements
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {visit.specialRequirements}
                  </p>
                </div>
              )}

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <p className="text-sm text-slate-400">
                  Request Status:{" "}
                  <span className="font-bold text-white">
                    {visit.requestStatus}
                  </span>
                </p>
                <p className="text-sm text-slate-400">
                  Assignment Status:{" "}
                  <span className="font-bold text-emerald-400">
                    {visit.assignmentStatus}
                  </span>
                </p>
                <p className="text-sm text-slate-400">
                  Assigned At:{" "}
                  <span className="font-bold text-white">
                    {formatDateTime(visit.assignedAt)}
                  </span>
                </p>
                <p className="text-sm text-slate-400">
                  Company:{" "}
                  <span className="font-bold text-white">
                    {visit.companyName}
                  </span>
                </p>
              </div>

              {isVisited ? (
                <div className="mt-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                  <p className="text-sm font-bold text-emerald-400">
                    Site Visit Report Submitted
                  </p>

                  <p className="mt-2 text-sm text-slate-300">
                    Visited At: {formatDateTime(visit.visitedAt)}
                  </p>

                  {visit.siteVisitNote && (
                    <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950/80 p-4 text-sm leading-6 text-slate-300">
                      {visit.siteVisitNote}
                    </pre>
                  )}

                  {visit.suggestedProjectStages?.length > 0 && (
                    <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-4">
                      <p className="text-sm font-bold text-amber-400">
                        Suggested Construction Stages
                      </p>

                      <div className="mt-3 space-y-2">
                        {visit.suggestedProjectStages.map((stage, index) => {
                          const materialsForStage = (visit.stageMaterials || []).filter(
                            (item) =>
                              Number(item.stageOrder || item.stage_order) === index + 1 ||
                              String(item.stageName || item.stage_name || "").toLowerCase() ===
                                String(stage || "").toLowerCase(),
                          );

                          return (
                            <div
                              key={`${visit.assignmentId}-saved-stage-${index}`}
                              className="rounded-xl border border-slate-800 bg-[#0B1120] p-4"
                            >
                              <div className="flex gap-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-sm font-extrabold text-amber-400">
                                  {index + 1}
                                </span>

                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-extrabold text-slate-100">{stage}</p>

                                  {materialsForStage.length === 0 ? (
                                    <p className="mt-2 text-xs text-slate-500">
                                      No material details found for this stage.
                                    </p>
                                  ) : (
                                    <div className="mt-3 space-y-2">
                                      {materialsForStage.map((material) => {
                                        const isNone =
                                          material.noMaterialRequired ||
                                          String(
                                            material.itemName ||
                                              material.item_name ||
                                              material.item_name_snapshot ||
                                              "",
                                          ).toLowerCase() === "none";

                                        return (
                                          <div
                                            key={`${visit.assignmentId}-${stage}-${material.id}`}
                                            className="rounded-xl border border-slate-700 bg-slate-950/80 p-3"
                                          >
                                            <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">
                                              <p className="font-bold text-white">
                                                {isNone
                                                  ? "None - No material required"
                                                  : material.itemName ||
                                                    material.item_name ||
                                                    material.item_name_snapshot ||
                                                    "Material"}
                                              </p>

                                              {!isNone && (
                                                <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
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
                </div>
              ) : (
                <form
                  onSubmit={(event) => submitReport(event, visit)}
                  className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  <h4 className="text-lg font-extrabold text-white">
                    Submit Site Visit Report
                  </h4>
                  <p className="mt-1 text-sm text-slate-400">
                    Fill this after physically visiting the land/site.
                  </p>

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <input
                      type="text"
                      value={form.siteCondition || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "siteCondition",
                          event.target.value,
                        )
                      }
                      placeholder="Site condition"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                      required
                    />

                    <input
                      type="text"
                      value={form.roadAccess || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "roadAccess",
                          event.target.value,
                        )
                      }
                      placeholder="Road access"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.waterAvailability || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "waterAvailability",
                          event.target.value,
                        )
                      }
                      placeholder="Water availability"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.electricityAvailability || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "electricityAvailability",
                          event.target.value,
                        )
                      }
                      placeholder="Electricity availability"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.landSizeConfirmation || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "landSizeConfirmation",
                          event.target.value,
                        )
                      }
                      placeholder="Land size confirmation"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.groundCondition || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "groundCondition",
                          event.target.value,
                        )
                      }
                      placeholder="Ground / soil condition"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.constructionDifficulty || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "constructionDifficulty",
                          event.target.value,
                        )
                      }
                      placeholder="Construction difficulty"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />

                    <input
                      type="text"
                      value={form.suggestedMaterials || ""}
                      onChange={(event) =>
                        updateReportForm(
                          assignmentId,
                          "suggestedMaterials",
                          event.target.value,
                        )
                      }
                      placeholder="Suggested materials"
                      className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                    />
                  </div>

                  <textarea
                    value={form.specialNotes || ""}
                    onChange={(event) =>
                      updateReportForm(
                        assignmentId,
                        "specialNotes",
                        event.target.value,
                      )
                    }
                    placeholder="Special notes for the construction company"
                    rows="4"
                    className="mt-4 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                  />

                  <div className="mt-5 rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h4 className="text-lg font-extrabold text-white">
                          Suggested Construction Stages & Materials
                        </h4>
                        <p className="mt-1 text-sm text-slate-400">
                          Select the stage, then add required hardware items
                          under that stage. If no material is needed, select
                          None and explain why.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => addStage(assignmentId)}
                        className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-extrabold text-black transition hover:bg-amber-400"
                      >
                        + Add Stage
                      </button>
                    </div>

                    <div className="space-y-5">
                      {stages.map((stage, index) => {
                        const materialRows = getStageMaterials(
                          assignmentId,
                          index,
                          stage,
                        );

                        return (
                          <div
                            key={`${assignmentId}-stage-${index}`}
                            className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                          >
                            <div className="grid gap-3 md:grid-cols-[auto_1fr_auto]">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 font-extrabold text-amber-400">
                                {index + 1}
                              </div>

                              <input
                                type="text"
                                value={stage}
                                onChange={(event) =>
                                  updateStage(
                                    assignmentId,
                                    index,
                                    event.target.value,
                                  )
                                }
                                placeholder={`Stage ${index + 1}`}
                                className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                                required
                              />

                              <button
                                type="button"
                                onClick={() => removeStage(assignmentId, index)}
                                className="rounded-xl border border-red-500/30 px-4 py-2 text-sm font-bold text-red-300 transition hover:bg-red-500 hover:text-white"
                              >
                                Remove Stage
                              </button>
                            </div>

                            <div className="mt-4 rounded-2xl border border-amber-500/10 bg-amber-500/5 p-4">
                              <div className="mb-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                  <p className="text-sm font-bold text-amber-400">
                                    Material details for this stage
                                  </p>
                                  <p className="mt-1 text-xs text-slate-400">
                                    Material item is mandatory. Quantity is
                                    mandatory unless item is None.
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    addStageMaterial(
                                      assignmentId,
                                      index,
                                      stage,
                                    )
                                  }
                                  className="rounded-xl border border-amber-500/30 px-4 py-2 text-sm font-bold text-amber-300 transition hover:bg-amber-500 hover:text-black"
                                >
                                  + Add Material
                                </button>
                              </div>

                              <div className="space-y-3">
                                {materialRows.map((row, rowIndex) => (
                                  <StageMaterialRow
                                    key={row.rowId}
                                    assignmentId={assignmentId}
                                    stageIndex={index}
                                    stageName={stage}
                                    row={row}
                                    rowIndex={rowIndex}
                                    hardwareItems={hardwareItems}
                                    updateStageMaterial={updateStageMaterial}
                                    removeStageMaterial={removeStageMaterial}
                                    canRemove={materialRows.length > 1}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <textarea
                    value={form.siteVisitNote || ""}
                    onChange={(event) =>
                      updateReportForm(
                        assignmentId,
                        "siteVisitNote",
                        event.target.value,
                      )
                    }
                    placeholder="Additional note"
                    rows="3"
                    className="mt-4 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
                  />

                  <button
                    type="submit"
                    className="mt-4 rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
                  >
                    Submit Site Visit Report
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StageMaterialRow({
  assignmentId,
  stageIndex,
  stageName,
  row,
  rowIndex,
  hardwareItems,
  updateStageMaterial,
  removeStageMaterial,
  canRemove,
}) {
  const selectedItem = hardwareItems.find(
    (item) => String(item.id) === String(row.hardwareItemId),
  );
  const isNone = Boolean(selectedItem?.isNone);

  const update = (field, value) =>
    updateStageMaterial(
      assignmentId,
      stageIndex,
      stageName,
      row.rowId,
      field,
      value,
    );

  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-extrabold text-white">
          Material Row {rowIndex + 1}
        </p>

        {canRemove && (
          <button
            type="button"
            onClick={() => removeStageMaterial(assignmentId, row.rowId)}
            className="rounded-lg border border-red-500/30 px-3 py-1 text-xs font-bold text-red-300 transition hover:bg-red-500 hover:text-white"
          >
            Remove
          </button>
        )}
      </div>

      <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(260px,1.4fr)_minmax(120px,0.7fr)_minmax(120px,0.7fr)]">
        <HardwareItemCombobox
          row={row}
          selectedItem={selectedItem}
          hardwareItems={hardwareItems}
          update={update}
        />

        <input
          type="number"
          min="0"
          step="0.01"
          value={row.quantity || ""}
          onChange={(event) => update("quantity", event.target.value)}
          placeholder={isNone ? "Not needed" : "Quantity"}
          disabled={isNone}
          required={!isNone}
          className="w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
        />

        <input
          type="text"
          value={isNone ? "none" : row.unit || selectedItem?.defaultUnit || ""}
          onChange={(event) => update("unit", event.target.value)}
          placeholder="Unit"
          disabled={isNone}
          className="w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>

      {selectedItem?.description && (
        <p className="mt-2 text-xs leading-5 text-slate-500">
          {selectedItem.description}
        </p>
      )}

      <textarea
        value={row.description || ""}
        onChange={(event) => update("description", event.target.value)}
        placeholder={
          isNone
            ? "Mandatory: explain why no material is required for this stage"
            : "Optional: justify why this material is needed"
        }
        rows="3"
        required={isNone}
        className="mt-3 w-full min-w-0 resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
      />

      {isNone && (
        <p className="mt-2 text-xs font-bold text-amber-300">
          None selected: description is mandatory and quantity is not required.
        </p>
      )}
    </div>
  );
}

function HardwareItemCombobox({ row, selectedItem, hardwareItems, update }) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel = selectedItem
    ? `${selectedItem.itemName} (${selectedItem.category})`
    : "";
  const inputValue = row.searchText ?? selectedLabel;
  const searchText = String(inputValue || "").toLowerCase().trim();

  const filteredItems = hardwareItems.filter((item) => {
    if (!searchText) return true;

    return (
      item.itemName.toLowerCase().includes(searchText) ||
      item.category.toLowerCase().includes(searchText)
    );
  });

  const handleSearchChange = (value) => {
    update("searchText", value);
    setIsOpen(true);

    if (row.hardwareItemId && value !== selectedLabel) {
      update("hardwareItemId", "");
    }
  };

  const handleSelectItem = (item) => {
    update("selectedHardwareItem", item);
    setIsOpen(false);
  };

  return (
    <div className="relative min-w-0">
      <Search
        size={18}
        className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-amber-400"
      />

      <input
        type="text"
        value={inputValue}
        onChange={(event) => handleSearchChange(event.target.value)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => window.setTimeout(() => setIsOpen(false), 150)}
        placeholder="Search and select hardware item"
        className="w-full min-w-0 rounded-xl border border-slate-700 bg-slate-950 py-3 pl-11 pr-4 text-white outline-none focus:border-amber-500"
        required={!row.hardwareItemId}
      />

      {isOpen && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-72 overflow-y-auto rounded-2xl border border-slate-700 bg-slate-950 shadow-2xl shadow-black/60">
          <div className="sticky top-0 border-b border-slate-800 bg-slate-950 px-4 py-3 text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
            Search results
          </div>

          {filteredItems.length === 0 ? (
            <div className="px-4 py-4 text-sm text-slate-400">
              No hardware items found.
            </div>
          ) : (
            filteredItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onMouseDown={(event) => {
                  event.preventDefault();
                  handleSelectItem(item);
                }}
                className={`flex w-full flex-col px-4 py-3 text-left transition hover:bg-amber-500 hover:text-black ${
                  String(row.hardwareItemId) === String(item.id)
                    ? "bg-amber-500 text-black"
                    : "text-white"
                }`}
              >
                <span className="text-sm font-extrabold">{item.itemName}</span>
                <span
                  className={`text-xs ${
                    String(row.hardwareItemId) === String(item.id)
                      ? "text-black/70"
                      : "text-slate-400"
                  }`}
                >
                  {item.category} • Unit: {item.defaultUnit}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function InfoLine({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <div className="mb-2 flex items-center gap-2 text-amber-400">
        <Icon size={16} />
        <p className="text-xs font-bold uppercase tracking-[0.2em]">{label}</p>
      </div>
      <p className="font-bold text-white">{value || "Not specified"}</p>
    </div>
  );
}

function ProjectsPanel({ projects, isLoading, openProgress }) {
  if (isLoading) {
    return <StateCard text="Loading assigned projects..." />;
  }

  if (projects.length === 0) {
    return (
      <StateCard text="No active projects assigned yet. Active projects appear after the client payment and company project approval." />
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">My Projects</h2>
        <p className="mt-1 text-sm text-slate-400">
          Open a project progress action and save the day-by-day site progress.
          The latest percentage is shared with the company and client.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {projects.map((project) => {
          const progressPercent = Number(project.progress || 0);
          const isCompleted = progressPercent >= 100;

          return (
            <div
              key={project.id}
              className={`rounded-3xl border p-5 shadow-xl transition-all duration-300 ${
                isCompleted
                  ? "border-emerald-500/50 bg-emerald-950/20 shadow-emerald-500/10 hover:border-emerald-400"
                  : "border-slate-800 bg-slate-950/70 shadow-black/20 hover:border-amber-500/60"
              }`}
            >
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-white">
                    {project.projectName || project.name}
                  </h3>
                  <p className="mt-1 text-sm text-amber-400">
                    Client: {project.clientName}
                  </p>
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

              <p className="text-sm text-slate-400">
                Location: {project.location || "Not specified"}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Budget: {formatCurrency(project.budget)}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Stage: {project.currentStage || project.stage}
              </p>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-slate-400">Progress</span>
                  <span
                    className={`font-extrabold ${
                      isCompleted ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {progressPercent}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full transition-all duration-500 ${
                      isCompleted ? "bg-emerald-400 shadow-md shadow-emerald-400/50" : "bg-amber-500"
                    }`}
                    style={{ width: `${Math.min(progressPercent, 100)}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => openProgress(project)}
                className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-extrabold transition ${
                  isCompleted
                    ? "bg-emerald-500 text-black hover:bg-emerald-400"
                    : "bg-amber-500 text-black hover:bg-amber-400"
                }`}
              >
                {isCompleted ? "Completed (Update Details)" : "Update Today's Progress"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ProjectSelect({ projects, value, update }) {
  return (
    <select
      value={value}
      onChange={(event) => update("projectId", event.target.value)}
      className="min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
      required
    >
      <option value="">Select assigned active project</option>
      {projects.map((project) => (
        <option key={project.id} value={project.id}>
          {project.projectName || project.name}
        </option>
      ))}
    </select>
  );
}

function FormShell({ title, description, children, submit }) {
  return (
    <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
      <form onSubmit={submit} className="space-y-4">
        {children}
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
        >
          Save to Database
        </button>
      </form>
    </section>
  );
}

function ProgressForm({ projects, form, setForm, submit }) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const stagesList = form.stagesList || [];
  const stageProgress = form.stageProgress || {};

  const handleStagePercentChange = (stageName, value) => {
    const percent = Math.max(0, Math.min(100, Number(value) || 0));
    const updated = {
      ...stageProgress,
      [stageName]: percent,
    };

    const total = Object.values(updated).reduce((sum, p) => sum + p, 0);
    const overall =
      stagesList.length > 0 ? Math.round(total / stagesList.length) : percent;

    const currentActiveStage =
      stagesList.find((st) => (updated[st] || 0) < 100) ||
      stagesList[stagesList.length - 1];

    setForm((prev) => ({
      ...prev,
      stageProgress: updated,
      progress: overall,
      stage: currentActiveStage,
    }));
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
          Stage-Wise Progress & Daily Labor
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Update completion percentage for construction stages and record today's site labor attendance.
        </p>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3">
        <span className="font-extrabold text-amber-200">
          {projects[0]?.projectName || projects[0]?.name || "Project"}
        </span>
        <span className="rounded-lg bg-amber-500 px-3 py-1 text-sm font-black text-black">
          Overall: {form.progress}%
        </span>
      </div>

      {/* 1. All Stages List - No inner scrollbar, expands naturally */}
      <div className="space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Construction Stages
        </p>
        {stagesList.map((stageName, idx) => {
          const currentPercent = stageProgress[stageName] ?? 0;
          return (
            <div
              key={stageName}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-3"
            >
              <div className="min-w-0 flex-1">
                <span className="mr-2 text-xs font-bold text-amber-400">
                  #{idx + 1}
                </span>
                <span className="text-sm font-semibold text-white">
                  {stageName}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={currentPercent}
                  onChange={(e) =>
                    handleStagePercentChange(stageName, e.target.value)
                  }
                  className="w-24 cursor-pointer accent-amber-500 sm:w-36"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={currentPercent}
                  onChange={(e) =>
                    handleStagePercentChange(stageName, e.target.value)
                  }
                  className="w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-center text-sm font-bold text-white outline-none focus:border-amber-500"
                />
                <span className="text-xs text-slate-400">%</span>
              </div>
            </div>
          );
        })}
      </div>

      <div>
        <label className="text-xs font-bold uppercase text-slate-400">
          Current Active Stage
        </label>
        <input
          type="text"
          value={form.stage}
          readOnly
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-2 text-sm font-bold text-amber-300 outline-none"
        />
      </div>

      <textarea
        value={form.note}
        onChange={(event) => update("note", event.target.value)}
        placeholder="Progress note or specific stage remarks..."
        rows="2"
        className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-white outline-none focus:border-amber-500"
      />

      {/* 2. In-built Labor Attendance Section */}
      <div className="space-y-3 rounded-2xl border border-slate-800 bg-[#0B1120] p-4">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
            <UserCheck size={16} />
            Today's Labor Attendance (Optional)
          </p>
          <span className="text-xs text-slate-500">
            Date: {form.attendanceDate || todayText()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="text-[11px] text-slate-400">Total Workers</label>
            <input
              type="number"
              min="0"
              value={form.totalWorkers || ""}
              onChange={(e) => update("totalWorkers", e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Present</label>
            <input
              type="number"
              min="0"
              value={form.presentWorkers || ""}
              onChange={(e) => update("presentWorkers", e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-emerald-400 outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Absent</label>
            <input
              type="number"
              min="0"
              value={form.absentWorkers || ""}
              onChange={(e) => update("absentWorkers", e.target.value)}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-red-400 outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400">Overtime (Hours)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.overtimeHours || ""}
              onChange={(e) => update("overtimeHours", e.target.value)}
              placeholder="0.0"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-amber-300 outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <input
          type="text"
          value={form.laborNote || ""}
          onChange={(e) => update("laborNote", e.target.value)}
          placeholder="Labor note (e.g. 2 carpenters, 4 masons on site)"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none focus:border-amber-500"
        />
      </div>

      <button
        type="submit"
        className="w-full rounded-xl bg-amber-500 py-3.5 text-base font-extrabold text-black transition hover:bg-amber-400"
      >
        Save to Database
      </button>
    </form>
  );
}

function LaborForm({ projects, form, setForm, submit }) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <FormShell
      title="Labor Attendance"
      description="Save daily worker attendance for an active assigned project."
      submit={submit}
    >
      <ProjectSelect
        projects={projects}
        value={form.projectId}
        update={update}
      />
      <div>
        <label className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
          <CalendarDays size={16} className="text-amber-400" />
          Select Attendance Date
        </label>
        <input
          type="date"
          value={form.attendanceDate}
          max={todayText()}
          onClick={(event) => event.currentTarget.showPicker?.()}
          onKeyDown={(event) => event.preventDefault()}
          onChange={(event) => update("attendanceDate", event.target.value)}
          className="w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
          required
        />
        <p className="mt-2 text-xs text-slate-500">
          Choose the date from the calendar. One saved record is kept per project per day.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <input
          type="number"
          min="0"
          value={form.totalWorkers}
          onChange={(event) => update("totalWorkers", event.target.value)}
          placeholder="Total workers"
          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
          required
        />
        <input
          type="number"
          min="0"
          value={form.presentWorkers}
          onChange={(event) => update("presentWorkers", event.target.value)}
          placeholder="Present workers"
          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
          required
        />
        <input
          type="number"
          min="0"
          value={form.absentWorkers}
          onChange={(event) => update("absentWorkers", event.target.value)}
          placeholder="Absent workers"
          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        />
        <input
          type="number"
          min="0"
          step="0.5"
          value={form.overtimeHours}
          onChange={(event) => update("overtimeHours", event.target.value)}
          placeholder="Overtime hours"
          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
        />
      </div>
      <textarea
        value={form.note}
        onChange={(event) => update("note", event.target.value)}
        placeholder="Attendance note"
        rows="4"
        className="min-w-0 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
      />
    </FormShell>
  );
}

function MaterialForm({
  projects,
  hardwareItems = [],
  form,
  setForm,
  submit,
}) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const selectMaterial = (hardwareItemId) => {
    const selected = hardwareItems.find(
      (item) => String(item.id) === String(hardwareItemId),
    );

    setForm((prev) => ({
      ...prev,
      hardwareItemId,
      material: selected?.itemName || "",
      unit: selected?.defaultUnit || "",
    }));
  };

  return (
    <FormShell
      title="Project Material Shortage Request"
      description="If an active project runs short of a material, select the project and material, enter the missing quantity, and send the request to the construction company. The company can review it and forward it to a supplier for delivery."
      submit={submit}
    >
      <ProjectSelect
        projects={projects}
        value={form.projectId}
        update={update}
      />

      <select
        value={form.hardwareItemId}
        onChange={(event) => selectMaterial(event.target.value)}
        className="min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
        required
      >
        <option value="">Select missing material</option>
        {hardwareItems
          .filter((item) => !item.isNone)
          .map((item) => (
            <option key={item.id} value={item.id}>
              {item.itemName} ({item.category}) - {item.defaultUnit}
            </option>
          ))}
      </select>

      <div className="grid gap-4 md:grid-cols-[1fr_0.45fr]">
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={form.quantity}
          onChange={(event) => update("quantity", event.target.value)}
          placeholder="Missing quantity"
          className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-amber-500"
          required
        />
        <input
          type="text"
          value={form.unit}
          readOnly
          placeholder="Unit"
          className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-300 outline-none"
        />
      </div>

      <textarea
        value={form.note}
        onChange={(event) => update("note", event.target.value)}
        placeholder="Why is this material needed? Add any urgency or site note."
        rows="4"
        className="min-w-0 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
      />
    </FormShell>
  );
}

function SafetyForm({ projects, form, setForm, submit }) {
  const update = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  return (
    <FormShell
      title="Safety / Quality Report"
      description="Report safety issues or quality problems from the active project."
      submit={submit}
    >
      <ProjectSelect
        projects={projects}
        value={form.projectId}
        update={update}
      />
      <input
        type="text"
        value={form.issueType}
        onChange={(event) => update("issueType", event.target.value)}
        placeholder="Issue type. Example: Safety, Quality, Delay"
        className="min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
        required
      />
      <select
        value={form.severity}
        onChange={(event) => update("severity", event.target.value)}
        className="min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="critical">Critical</option>
      </select>
      <textarea
        value={form.description}
        onChange={(event) => update("description", event.target.value)}
        placeholder="Describe the issue"
        rows="4"
        className="min-w-0 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-white outline-none focus:border-amber-500 sm:px-4"
        required
      />
    </FormShell>
  );
}

function ActivityPanel({
  activity,
  projects = [],
  form,
  setForm,
  submit,
}) {
  const updateForm = (field, value) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const items = [
    ...activity.updates.map((item) => ({
      ...item,
      type: item.updateType === "general" ? "Daily Site Activity" : "Progress",
      projectName: item.projectName || item.project_name || "Project",
      title:
        item.updateType === "general"
          ? item.title || "Daily Site Activity"
          : `Progress: ${item.title || item.stage || "Project Update"}`,
      description: item.note || item.description || "Project update",
    })),
    ...activity.labor.map((item) => ({
      ...item,
      type: "Labor",
      projectName: item.projectName || item.project_name || "Project",
      title: `Labor Attendance - ${item.attendanceDate || ""}`,
      description: `${item.presentWorkers ?? item.present_workers ?? 0}/${item.totalWorkers ?? item.total_workers ?? 0} workers present. ${item.note || ""}`,
    })),
    ...activity.materials.map((item) => ({
      ...item,
      type: "Material Shortage",
      projectName: item.projectName || item.project_name || "Project",
      title: `Material: ${item.materialName || item.material || "Material"}`,
      description: `${item.quantity || ""} requested. Status: ${String(item.status || "pending").replaceAll("_", " ")}. ${item.note || ""}`,
    })),
    ...activity.safety.map((item) => ({
      ...item,
      type: "Safety / Quality",
      projectName: item.projectName || item.project_name || "Project",
      title:
        item.title ||
        `Safety: ${item.issueType || item.issue_type || "Report"}`,
      description: `${item.severity || "medium"} severity. ${item.description || ""}`,
    })),
  ].sort(
    (a, b) =>
      new Date(b.createdAt || b.created_at || 0) -
      new Date(a.createdAt || a.created_at || 0),
  );

  const grouped = Array.from(
    items.reduce((map, item) => {
      const key = String(item.projectId || item.project_id || item.projectName);
      map.set(key, [...(map.get(key) || []), item]);
      return map;
    }, new Map()),
  );

  return (
    <section className="min-w-0 space-y-4 sm:space-y-6">
      <div className="rounded-[2rem] border border-amber-500/20 bg-slate-950/70 p-6 shadow-xl shadow-black/20">
        <div className="mb-5">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
            Daily Site Journal
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-white">
            My Activity
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Add a short description of the work completed at the site today.
            Every entry is stored by project and date and is visible to the construction company.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <ProjectSelect
            projects={projects}
            value={form.projectId}
            update={updateForm}
          />
          <input
            type="text"
            value={form.title}
            onChange={(event) => updateForm("title", event.target.value)}
            placeholder="Activity title (optional). Example: Foundation concrete work"
            className="w-full rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500"
          />
          <textarea
            value={form.description}
            onChange={(event) => updateForm("description", event.target.value)}
            rows="5"
            required
            placeholder="Describe today's work, completed tasks, delays, site conditions, or important observations."
            className="w-full resize-none rounded-xl border border-slate-700 bg-[#070A0F] px-4 py-3 text-white outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            className="rounded-xl bg-amber-500 px-5 py-3 font-extrabold text-black transition hover:bg-amber-400"
          >
            Save Today&apos;s Activity
          </button>
        </form>
      </div>

      <div className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="mb-5">
          <h3 className="text-xl font-extrabold text-white">
            Project-wise Activity History
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Daily site activity, progress, attendance, material shortages, and safety reports are stored chronologically.
          </p>
        </div>

        {grouped.length === 0 ? (
          <StateCard text="No supervisor activity saved yet." />
        ) : (
          <div className="space-y-5">
            {grouped.map(([projectKey, projectItems]) => (
              <details
                key={projectKey}
                className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] sm:rounded-3xl"
              >
                <summary className="cursor-pointer list-none p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-400">
                        Project Activity
                      </p>
                      <h4 className="mt-1 text-xl font-extrabold text-white">
                        {projectItems[0]?.projectName || "Project"}
                      </h4>
                    </div>
                    <span className="rounded-full border border-slate-700 px-3 py-1 text-xs font-bold text-slate-300">
                      {projectItems.length} records
                    </span>
                  </div>
                </summary>

                <div className="space-y-3 border-t border-slate-800 p-5">
                  {projectItems.map((item) => (
                    <div
                      key={`${item.type}-${item.id}`}
                      className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4"
                    >
                      <div className="flex flex-col justify-between gap-2 md:flex-row md:items-start">
                        <div>
                          <p className="font-extrabold text-white">{item.title}</p>
                          <p className="mt-1 text-sm leading-6 text-slate-400">
                            {item.description}
                          </p>
                        </div>
                        <span className="w-fit rounded-full bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-400">
                          {item.type}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {formatDateTime(item.createdAt || item.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function ClientMaterialReportsPanel({ reports = [], isLoading }) {
  const [selectedReport, setSelectedReport] = useState(null);

  if (isLoading) {
    return <StateCard text="Loading client material reports..." />;
  }

  if (reports.length === 0) {
    return (
      <StateCard text="No client material reports have been assigned to you yet." />
    );
  }

  const projectGroups = Array.from(
    reports.reduce((map, report) => {
      const key = String(report.projectRequestId || report.project_request_id || report.id);
      map.set(key, [...(map.get(key) || []), report]);
      return map;
    }, new Map()),
  ).map(([key, records]) => ({
    key,
    records,
    report: records[0],
  }));

  return (
    <>
      <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
        <div className="mb-6">
          <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
            Client Material Reports
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Reports are stored project-wise. Click a project card to review the
            complete client material report, supplier allocation, prices, charges, and decision.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projectGroups.map(({ key, records, report }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedReport(report)}
              className="group rounded-3xl border border-slate-800 bg-[#0B1120] p-5 text-left transition hover:-translate-y-1 hover:border-amber-500/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-amber-400">
                    Project #{report.projectRequestId || key}
                  </p>
                  <h3 className="mt-2 text-xl font-extrabold text-white">
                    {report.projectTitle || "Construction Project"}
                  </h3>
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-extrabold uppercase text-emerald-300">
                  {String(report.status || "sent").replaceAll("_", " ")}
                </span>
              </div>

              <p className="mt-4 text-sm text-slate-400">
                Client: <span className="font-bold text-white">{report.clientName || "Client"}</span>
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Final Total:{" "}
                <span className="font-extrabold text-emerald-400">
                  {formatCurrency(report.totalAmount)}
                </span>
              </p>
              <p className="mt-2 text-sm text-slate-400">
                Material Items:{" "}
                <span className="font-bold text-white">
                  {Array.isArray(report.items) ? report.items.length : 0}
                </span>
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {records.length} report revision{records.length === 1 ? "" : "s"}
              </p>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm font-extrabold text-amber-300">
                <span>View Report Details</span>
                <span className="transition group-hover:translate-x-1">→</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedReport && (
        <div
          className="fixed inset-0 z-[170] overflow-y-auto bg-black/85 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReport(null);
          }}
        >
          <div className="mx-auto my-6 max-w-6xl">
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                className="rounded-xl border border-slate-700 bg-[#070A0F] p-3 text-slate-300 hover:border-red-500 hover:text-red-300"
              >
                <X size={18} />
              </button>
            </div>
            <ClientMaterialReportDetailsList
              reports={[selectedReport]}
              isLoading={false}
            />
          </div>
        </div>
      )}
    </>
  );
}

function ClientMaterialReportDetailsList({ reports = [], isLoading }) {
  if (isLoading) {
    return <StateCard text="Loading client material reports..." />;
  }

  if (reports.length === 0) {
    return (
      <StateCard text="No client material reports have been assigned to you yet." />
    );
  }

  return (
    <section className="min-w-0 rounded-[1.5rem] border border-slate-800 bg-slate-950/70 p-4 shadow-xl shadow-black/20 sm:rounded-[2rem] sm:p-6">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">
          Client Material Reports
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Material selections, supplier prices, company charges, and client
          decisions for projects assigned to you.
        </p>
      </div>

      <div className="space-y-5">
        {reports.map((report) => {
          const items = Array.isArray(report.items) ? report.items : [];
          const charges = Array.isArray(report.charges) ? report.charges : [];
          const statusText = String(report.status || "sent").replaceAll("_", " ");

          return (
            <article
              key={report.id || report.projectRequestId}
              className="min-w-0 overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] sm:rounded-3xl"
            >
              <div className="flex flex-col justify-between gap-4 border-b border-slate-800 p-5 lg:flex-row lg:items-start">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-amber-400">
                    {report.projectTitle || "Project Material Report"}
                  </p>
                  <h3 className="mt-2 text-2xl font-extrabold text-white">
                    {report.title || "Client Material Report"}
                  </h3>
                  <p className="mt-2 text-sm text-slate-400">
                    Client: <span className="font-bold text-white">{report.clientName || "Client"}</span>
                    {" • "}
                    Company: <span className="font-bold text-white">{report.companyName || report.companyOwnerName || "Construction Company"}</span>
                  </p>
                  {report.projectLocation && (
                    <p className="mt-1 text-sm text-slate-500">
                      Location: {report.projectLocation}
                    </p>
                  )}
                </div>

                <span className="w-fit rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] text-amber-300">
                  {statusText}
                </span>
              </div>

              <div className="grid gap-px bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
                <ReportValue
                  label="Material Subtotal"
                  value={formatCurrency(report.materialSubtotal)}
                />
                <ReportValue
                  label="Additional Charges"
                  value={formatCurrency(report.additionalChargesTotal)}
                />
                <ReportValue
                  label="Final Total"
                  value={formatCurrency(report.totalAmount)}
                />
                <ReportValue
                  label="Estimated Work"
                  value={
                    report.estimatedWorkingDays
                      ? `${report.estimatedWorkingDays} working days`
                      : "Not specified"
                  }
                />
              </div>

              <div className="space-y-4 p-3 sm:p-5">
                {report.companyNote && (
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                      Company Note
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      {report.companyNote}
                    </p>
                  </div>
                )}

                {report.clientNote && (
                  <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
                      Client Note
                    </p>
                    <p className="mt-2 text-sm leading-6 text-blue-100">
                      {report.clientNote}
                    </p>
                  </div>
                )}

                <details open className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/50">
                  <summary className="cursor-pointer p-4 font-extrabold text-white">
                    Selected Material Items ({items.length})
                  </summary>
                  <div className="space-y-3 border-t border-slate-800 p-4">
                    {items.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No material items are attached to this report.
                      </p>
                    ) : (
                      items.map((item, index) => (
                        <div
                          key={item.id || `${report.id}-item-${index}`}
                          className="rounded-2xl border border-slate-800 bg-[#070A0F] p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-400">
                                {item.stageName || "Project Stage"}
                              </p>
                              <p className="mt-1 font-extrabold text-white">
                                {item.itemName || "Material"}
                              </p>
                              <p className="mt-1 text-sm text-slate-400">
                                Supplier: {item.supplierName || "Not specified"}
                              </p>
                            </div>
                            <p className="font-extrabold text-emerald-400">
                              {formatCurrency(item.lineTotal)}
                            </p>
                          </div>

                          <div className="mt-3 grid gap-2 text-sm text-slate-400 sm:grid-cols-2 lg:grid-cols-4">
                            <span>
                              Requested: {Number(item.requestedQuantity || 0).toLocaleString()} {item.unit || ""}
                            </span>
                            <span>
                              Now: {Number(item.selectedNowQuantity || 0).toLocaleString()} {item.unit || ""}
                            </span>
                            <span>
                              Later: {Number(item.selectedLaterQuantity || 0).toLocaleString()} {item.unit || ""}
                            </span>
                            <span>
                              Unit price: {formatCurrency(item.unitPrice)}
                            </span>
                          </div>

                          {item.laterSupplyNote && (
                            <p className="mt-3 text-sm leading-6 text-amber-200">
                              Later supply note: {item.laterSupplyNote}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </details>

                {charges.length > 0 && (
                  <details className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/50">
                    <summary className="cursor-pointer p-4 font-extrabold text-white">
                      Company Additional Charges ({charges.length})
                    </summary>
                    <div className="space-y-3 border-t border-slate-800 p-4">
                      {charges.map((charge, index) => (
                        <div
                          key={charge.id || `${report.id}-charge-${index}`}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#070A0F] p-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="font-extrabold text-white">
                              {charge.chargeName || "Additional Charge"}
                            </p>
                            {charge.description && (
                              <p className="mt-1 text-sm text-slate-400">
                                {charge.description}
                              </p>
                            )}
                          </div>
                          <p className="font-extrabold text-emerald-400">
                            {formatCurrency(charge.lineTotal)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                <p className="text-xs text-slate-500">
                  Sent: {formatDateTime(report.supervisorSentAt || report.sentAt)}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ReportValue({ label, value }) {
  return (
    <div className="bg-slate-950/90 p-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-2 font-extrabold text-white">{value}</p>
    </div>
  );
}

function StateCard({ text }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-slate-400">
      {text}
    </div>
  );
}

function SupervisorIssuesPanel() {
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
      ? `${existingReply}\n\nSupervisor Reply: ${userText}`
      : `Supervisor Reply: ${userText}`;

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
    <section className="min-w-0 space-y-4 sm:space-y-6">
      <div className="rounded-[2rem] border border-slate-800 bg-slate-950/70 p-6 shadow-xl">
        <h2 className="text-xl font-extrabold leading-tight text-white sm:text-2xl">Report a Problem</h2>
        <p className="mt-1 text-sm text-slate-400">
          Facing website, site inspection, or delivery verification issues? Send a report directly to the Admin.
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
            placeholder="Issue Subject (e.g. Delivery verification sync error)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-amber-500"
            required
          />
          <textarea
            rows="3"
            placeholder="Describe your issue or obstacle clearly..."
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
          Track resolution progress and check responses from the Admin.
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
                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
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

export default SupervisorDashboard;