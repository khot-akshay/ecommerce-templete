"use client";
import React, { useState, useRef, useEffect } from "react";
import jsPDF from "jspdf";
import axiosInstance from "@/config/service/axios";

import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Trash2,
  Download,
  Calculator,
  Edit,
  RotateCcw,
} from "lucide-react";

type AreaItem = {
  id: string;
  title: string;
  roomType?: string;
  spaceType?: string;
  lengthFeet?: number;
  lengthInch?: number;
  widthFeet?: number;
  widthInch?: number;
  totalArea?: number;
  useDimensions: boolean;
  totalAreaInput?: number;
  tilesRequired?: number;
  // Per-item settings
  tileSize?: string;
  addTransport?: boolean;
  transportCharge?: number;
  groutWidth?: string;
  skirting?: string;
  wastage?: string;
};


export default function TileCalculatorPage() {
  const [items, setItems] = useState<AreaItem[]>([]);
  const [tileSize, setTileSize] = useState<string | undefined>("12x12");
  const [addTransport, setAddTransport] = useState(false);
  const [transportCharge, setTransportCharge] = useState<number>(20);
  const [finalTotal, setFinalTotal] = useState<number>(0);
  const [canDownloadQuote, setCanDownloadQuote] = useState(false);

  // Download modal state and customer info
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [customerMobile, setCustomerMobile] = useState<string>("");
  const [downloadErrors, setDownloadErrors] = useState<Record<string, string>>({});

  // Auto-update final total whenever items or charge settings change
  useEffect(() => {
    const calculatedTotalArea = items.reduce(
      (acc, it) => acc + calculateAreaForItem(it),
      0
    );

    // If any item has explicit charge settings, use per-item logic.
    const hasPerItemCharges = items.some(
      it => typeof it.addTransport !== "undefined" || typeof it.transportCharge !== "undefined"
    );

    if (hasPerItemCharges) {
      const totalWithCharges = items.reduce((acc, it) => {
        const area = calculateAreaForItem(it);
        const itemAddTransport = Boolean(it.addTransport);
        const itemTransportCharge = typeof it.transportCharge === "number" ? it.transportCharge : 0;
        if (itemAddTransport && itemTransportCharge > 0) {
          return acc + area + (area * itemTransportCharge) / 100;
        }
        return acc + area;
      }, 0);
      setFinalTotal(totalWithCharges);
    } else {
      // Fallback to global charge settings for backward compatibility
      let total = calculatedTotalArea;
      if (addTransport) {
        total += (calculatedTotalArea * transportCharge) / 100;
      }
      setFinalTotal(total);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, addTransport, transportCharge]);

  useEffect(() => {
    if (items.length === 0) {
      setCanDownloadQuote(false);
    }
  }, [items.length]);

  // Edit popup state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AreaItem | null>(null);
  const [editForm, setEditForm] = useState<AreaItem>({
    id: "",
    title: "",
    roomType: "",
    spaceType: "",
    lengthFeet: undefined,
    lengthInch: undefined,
    widthFeet: undefined,
    widthInch: undefined,
    totalAreaInput: undefined,
    useDimensions: true,
  });
  const [editDimensions, setEditDimensions] = useState<Array<{
    id: string;
    lengthFeet?: number;
    lengthInch?: number;
    widthFeet?: number;
    widthInch?: number;
  }>>([]);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});

  // Form state for current input
  const [currentForm, setCurrentForm] = useState<AreaItem>({
    id: "",
    title: "",
    roomType: "",
    spaceType: "",
    lengthFeet: undefined,
    lengthInch: undefined,
    widthFeet: undefined,
    widthInch: undefined,
    totalAreaInput: undefined,
    useDimensions: false,
  });

  // Multiple dimensions for current form
  const [currentDimensions, setCurrentDimensions] = useState<Array<{
    id: string;
    lengthFeet?: number;
    lengthInch?: number;
    widthFeet?: number;
    widthInch?: number;
  }>>([]);

  // Refs for auto-focus
  const roomTypeRef = useRef<HTMLButtonElement>(null);
  const spaceTypeRef = useRef<HTMLButtonElement>(null);
  const lengthFeetRef = useRef<HTMLInputElement>(null);
  const totalAreaRef = useRef<HTMLInputElement>(null);
  const widthFeetRef = useRef<HTMLInputElement>(null);

  // Inline validation errors for current form
  const [errors, setErrors] = useState<Record<string, string>>({});

  const clearError = (field: string) =>
    setErrors(prev => {
      const next = { ...prev } as Record<string, string>;
      delete next[field];
      return next;
    });

  const clearEditError = (field: string) =>
    setEditErrors(prev => {
      const next = { ...prev } as Record<string, string>;
      delete next[field];
      return next;
    });

  // helper: convert feet + inches to feet decimal
  const feetDecimal = (feet?: number, inch?: number) => {
    const f = feet || 0;
    const i = inch || 0;
    return f + i / 12;
  };

  const calculateAreaForItem = (it: AreaItem) => {
    if (!it) return 0;
    if (it.useDimensions) {
      const l = feetDecimal(it.lengthFeet, it.lengthInch);
      const w = feetDecimal(it.widthFeet, it.widthInch);
      const area = l * w;
      return Number(isFinite(area) ? area : 0);
    }
    return it.totalAreaInput || it.totalArea || 0;
  };

  const totalArea = items.reduce(
    (acc, it) => acc + calculateAreaForItem(it),
    0
  );

  // Calculate tiles for each item
  const calculateTilesForItem = (item: AreaItem) => {
    const effectiveTileSize = item.tileSize || tileSize;
    if (!effectiveTileSize) return 0;
    const [wStr, hStr] = effectiveTileSize.split("x");
    const w = Number(wStr);
    const h = Number(hStr);
    if (!w || !h) return 0;
    const tileAreaSqft = (w * h) / 144;
    if (tileAreaSqft === 0) return 0;
    const area = calculateAreaForItem(item);
    const needed = Math.ceil((area / tileAreaSqft) * 1.05);
    return Number(isFinite(needed) ? needed : 0);
  };

  // Update items with tile calculations
  const itemsWithTiles = items.map(item => ({
    ...item,
    tilesRequired: calculateTilesForItem(item)
  }));

  // Total tiles required
  const totalTilesRequired = itemsWithTiles.reduce(
    (acc, item) => acc + (item.tilesRequired || 0),
    0
  );

  // Add new dimension to current form
  const addDimension = () => {
    const newDimension = {
      id: `dim-${Date.now()}`,
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
    };
    setCurrentDimensions(prev => [...prev, newDimension]);
  };

  // Remove dimension from current form
  const removeDimension = (dimensionId: string) => {
    setCurrentDimensions(prev => prev.filter(dim => dim.id !== dimensionId));
  };

  // Update dimension
  const updateDimension = (dimensionId: string, field: string, value: number | undefined) => {
    setCurrentDimensions(prev =>
      prev.map(dim =>
        dim.id === dimensionId
          ? { ...dim, [field]: value }
          : dim
      )
    );
  };


  const handleAddMore = () => {
    // Inline validation (no alerts)
    const newErrors: Record<string, string> = {};
    if (!currentForm.roomType) newErrors.roomType = "Room type is required.";
    if (!currentForm.spaceType) newErrors.spaceType = "Space type is required.";

    if (currentForm.useDimensions) {
      if (currentDimensions.length === 0) {
        newErrors.dimensions = "At least one dimension is required.";
      } else {
        // Validate each dimension
        currentDimensions.forEach((dim, index) => {
          if (!dim.lengthFeet && dim.lengthFeet !== 0) {
            newErrors[`lengthFeet_${index}`] = "Length (feet) is required.";
          }
          if (!dim.widthFeet && dim.widthFeet !== 0) {
            newErrors[`widthFeet_${index}`] = "Width (feet) is required.";
          }
        });
      }
    } else {
      if (!currentForm.totalAreaInput && currentForm.totalAreaInput !== 0)
        newErrors.totalAreaInput = "Total area is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // focus first invalid in order
      if (newErrors.roomType) {
        roomTypeRef.current?.focus();
      } else if (newErrors.spaceType) {
        spaceTypeRef.current?.focus();
      } else if (newErrors.dimensions) {
        lengthFeetRef.current?.focus();
      } else if (newErrors.totalAreaInput) {
        totalAreaRef.current?.focus();
      }
      return;
    }

    if (currentForm.useDimensions) {
      // Create separate items for each dimension
      const newItems: AreaItem[] = currentDimensions.map((dim, index) => {
        const length = feetDecimal(dim.lengthFeet, dim.lengthInch);
        const width = feetDecimal(dim.widthFeet, dim.widthInch);
        const area = length * width;

        return {
          ...currentForm,
          id: `item-${Date.now()}-${index}`,
          title: `${currentForm.roomType} ${index + 1}`,
          lengthFeet: dim.lengthFeet,
          lengthInch: dim.lengthInch,
          widthFeet: dim.widthFeet,
          widthInch: dim.widthInch,
          totalArea: area,
          useDimensions: true,
          // Initialize per-item settings from current global selections
          tileSize,
          addTransport,
          transportCharge,
        };
      });

      setItems((prev) => [...prev, ...newItems]);
    } else {
      // Single item for total area
      const newItem: AreaItem = {
        ...currentForm,
        id: `item-${Date.now()}`,
        title: `${currentForm.roomType} ${items.length + 1}`,
        totalArea: currentForm.totalAreaInput || 0,
        // Initialize per-item settings from current global selections
        tileSize,
        addTransport,
        transportCharge,
      };

      setItems((prev) => [...prev, newItem]);
    }

    // Reset form
    setCurrentForm({
      id: "",
      title: "",
      roomType: "",
      spaceType: "",
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
      totalAreaInput: undefined,
      useDimensions: false,
    });
    setCurrentDimensions([]);
    setErrors({});

    // Auto-focus on first input (Room Type)
    setTimeout(() => {
      roomTypeRef.current?.focus();
    }, 100);
  };

  const handleRemoveGroup = (roomType: string, spaceType: string) => {
    setItems((prev) => prev.filter((p) => !(p.roomType === roomType && p.spaceType === spaceType)));
  };

  // Edit functions
  const openEditModal = (item: AreaItem) => {
    setEditingItem(item);
    setEditForm({
      ...item,
      useDimensions: item.useDimensions ?? true,
    });

    // Find all items in the same group (same roomType and spaceType)
    const groupItems = items.filter(i =>
      i.roomType === item.roomType && i.spaceType === item.spaceType
    );

    if (item.useDimensions) {
      // Initialize with all dimensions from the group
      const dimensions = groupItems.map((groupItem, index) => ({
        id: `edit-dim-${Date.now()}-${index}`,
        lengthFeet: groupItem.lengthFeet,
        lengthInch: groupItem.lengthInch,
        widthFeet: groupItem.widthFeet,
        widthInch: groupItem.widthInch,
      }));
      setEditDimensions(dimensions);
    } else {
      setEditDimensions([]);
    }

    setEditErrors({});
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingItem(null);
    setEditForm({
      id: "",
      title: "",
      roomType: "",
      spaceType: "",
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
      totalAreaInput: undefined,
      useDimensions: true,
    });
    setEditDimensions([]);
    setEditErrors({});
  };

  const addEditDimension = () => {
    const newDimension = {
      id: `edit-dim-${Date.now()}`,
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
    };
    setEditDimensions(prev => [...prev, newDimension]);
  };

  const removeEditDimension = (dimensionId: string) => {
    setEditDimensions(prev => prev.filter(dim => dim.id !== dimensionId));
  };

  const updateEditDimension = (dimensionId: string, field: string, value: number | undefined) => {
    setEditDimensions(prev =>
      prev.map(dim =>
        dim.id === dimensionId
          ? { ...dim, [field]: value }
          : dim
      )
    );
  };

  const handleSaveEdit = () => {
    // Validation
    const newErrors: Record<string, string> = {};
    if (!editForm.roomType) newErrors.roomType = "Room type is required.";
    if (!editForm.spaceType) newErrors.spaceType = "Space type is required.";

    if (editForm.useDimensions) {
      if (editDimensions.length === 0) {
        newErrors.dimensions = "At least one dimension is required.";
      } else {
        editDimensions.forEach((dim, index) => {
          if (!dim.lengthFeet && dim.lengthFeet !== 0) {
            newErrors[`lengthFeet_${index}`] = "Length (feet) is required.";
          }
          if (!dim.widthFeet && dim.widthFeet !== 0) {
            newErrors[`widthFeet_${index}`] = "Width (feet) is required.";
          }
        });
      }
    } else {
      if (!editForm.totalAreaInput && editForm.totalAreaInput !== 0)
        newErrors.totalAreaInput = "Total area is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setEditErrors(newErrors);
      return;
    }

    if (!editingItem) return;

    if (editForm.useDimensions && editDimensions.length > 0) {
      // Create new items for each dimension
      const newItems: AreaItem[] = editDimensions.map((dim, index) => {
        const length = feetDecimal(dim.lengthFeet, dim.lengthInch);
        const width = feetDecimal(dim.widthFeet, dim.widthInch);
        const area = length * width;

        return {
          ...editForm,
          id: `item-${Date.now()}-${index}`,
          title: `${editForm.roomType} ${index + 1}`,
          lengthFeet: dim.lengthFeet,
          lengthInch: dim.lengthInch,
          widthFeet: dim.widthFeet,
          widthInch: dim.widthInch,
          totalArea: area,
          useDimensions: true,
        };
      });

      // Remove all items from the group and add new ones
      setItems(prev => {
        const filtered = prev.filter(item =>
          !(item.roomType === editingItem.roomType && item.spaceType === editingItem.spaceType)
        );
        return [...filtered, ...newItems];
      });
    } else {
      // Single item for total area
      const newItem: AreaItem = {
        ...editForm,
        id: `item-${Date.now()}`,
        title: `${editForm.roomType} 1`,
        totalArea: editForm.totalAreaInput || 0,
        useDimensions: false,
      };

      // Remove all items from the group and add the new one
      setItems(prev => {
        const filtered = prev.filter(item =>
          !(item.roomType === editingItem.roomType && item.spaceType === editingItem.spaceType)
        );
        return [...filtered, newItem];
      });
    }

    closeEditModal();
  };

  // Group items by room type for display
  const groupedItems = items.reduce((groups, item) => {
    const key = `${item.roomType}-${item.spaceType}`;
    if (!groups[key]) {
      groups[key] = {
        roomType: item.roomType || "Room",
        spaceType: item.spaceType || "Space",
        items: [],
        totalArea: 0,
        totalTiles: 0,
      };
    }
    groups[key].items.push(item);
    groups[key].totalArea += calculateAreaForItem(item);
    groups[key].totalTiles += calculateTilesForItem(item);
    return groups;
  }, {} as Record<string, {
    roomType: string;
    spaceType: string;
    items: AreaItem[];
    totalArea: number;
    totalTiles: number;
  }>);

  const groupedItemsArray = Object.values(groupedItems);

  const handleCalculate = () => {
    // Check if there's current form data to add first.
    // Also force validation if there are no saved items yet.
    const hasCurrentFormData = currentForm.roomType && currentForm.spaceType &&
      ((currentForm.useDimensions && currentDimensions.length > 0) ||
        (!currentForm.useDimensions && currentForm.totalAreaInput !== undefined));
    const shouldValidateCurrent = hasCurrentFormData || items.length === 0;

    // Store current form data before resetting
    let newItemsToAdd: AreaItem[] = [];

    if (shouldValidateCurrent) {
      // Validate and add current form data first (same validation as handleAddMore)
      const newErrors: Record<string, string> = {};
      if (!currentForm.roomType) newErrors.roomType = "Room type is required.";
      if (!currentForm.spaceType) newErrors.spaceType = "Space type is required.";

      if (currentForm.useDimensions) {
        if (currentDimensions.length === 0) {
          newErrors.dimensions = "At least one dimension is required.";
        } else {
          // Validate each dimension
          currentDimensions.forEach((dim, index) => {
            if (!dim.lengthFeet && dim.lengthFeet !== 0) {
              newErrors[`lengthFeet_${index}`] = "Length (feet) is required.";
            }
            if (!dim.widthFeet && dim.widthFeet !== 0) {
              newErrors[`widthFeet_${index}`] = "Width (feet) is required.";
            }
          });
        }
      } else {
        if (!currentForm.totalAreaInput && currentForm.totalAreaInput !== 0)
          newErrors.totalAreaInput = "Total area is required.";
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
        // focus first invalid in order
        if (newErrors.roomType) {
          roomTypeRef.current?.focus();
        } else if (newErrors.spaceType) {
          spaceTypeRef.current?.focus();
        } else if (newErrors.dimensions) {
          lengthFeetRef.current?.focus();
        } else if (newErrors.totalAreaInput) {
          totalAreaRef.current?.focus();
        }
        return; // Don't calculate if validation fails
      }

      // Validation passed. If the user actually provided current form data, prepare items to add.
      if (hasCurrentFormData) {
        if (currentForm.useDimensions) {
          // Create separate items for each dimension
          newItemsToAdd = currentDimensions.map((dim, index) => {
            const length = feetDecimal(dim.lengthFeet, dim.lengthInch);
            const width = feetDecimal(dim.widthFeet, dim.widthInch);
            const area = length * width;

            return {
              ...currentForm,
              id: `item-${Date.now()}-${index}`,
              title: `${currentForm.roomType} ${index + 1}`,
              lengthFeet: dim.lengthFeet,
              lengthInch: dim.lengthInch,
              widthFeet: dim.widthFeet,
              widthInch: dim.widthInch,
              totalArea: area,
              useDimensions: true,
              // Initialize per-item settings from current global selections
              tileSize,
              addTransport,
              transportCharge,
            };
          });
        } else {
          // Single item for total area
          const areaValue = currentForm.totalAreaInput || 0;
          newItemsToAdd = [{
            ...currentForm,
            id: `item-${Date.now()}`,
            title: `${currentForm.roomType} ${items.length + 1}`,
            totalArea: areaValue,
            // Initialize per-item settings from current global selections
            tileSize,
            addTransport,
            transportCharge,
          }];
        }
      }

      // Add items to state (if any) and calculate in one go
      setItems((prev) => {
        const updatedItems = newItemsToAdd.length > 0 ? [...prev, ...newItemsToAdd] : [...prev];

        // Calculate total area from all items (including newly added)
        const calculatedTotalArea = updatedItems.reduce(
          (acc, it) => acc + calculateAreaForItem(it),
          0
        );

        // First set total considering current charge state...
        let total = calculatedTotalArea;
        if (addTransport) {
          total += (calculatedTotalArea * transportCharge) / 100;
        }
        setFinalTotal(total);

        // ...then reset tile size and transport selections
        setTileSize("12x12");
        setAddTransport(false);
        setTransportCharge(20);
        // And keep final total consistent with the reset (no charges applied)
        setFinalTotal(calculatedTotalArea);
        setCanDownloadQuote(updatedItems.length > 0);

        return updatedItems;
      });

      // Reset form after adding
      setCurrentForm({
        id: "",
        title: "",
        roomType: "",
        spaceType: "",
        lengthFeet: undefined,
        lengthInch: undefined,
        widthFeet: undefined,
        widthInch: undefined,
        totalAreaInput: undefined,
        useDimensions: false,
      });
      setCurrentDimensions([]);
      setErrors({});
    } else {
      // No new form data, just calculate from existing items
      const calculatedTotalArea = items.reduce(
        (acc, it) => acc + calculateAreaForItem(it),
        0
      );

      let total = calculatedTotalArea;
      if (addTransport) {
        total += (calculatedTotalArea * transportCharge) / 100;
      }
      setFinalTotal(total);

      // Reset tile size and charges after calculation to match requested behavior
      setTileSize("12x12");
      setAddTransport(false);
      setTransportCharge(20);
      setFinalTotal(calculatedTotalArea);
      setCanDownloadQuote(items.length > 0);
    }
  };

  const handleReset = () => {
    setItems([]);
    setTileSize("12x12");
    setAddTransport(false);
    setTransportCharge(20);
    setFinalTotal(0);
    setCanDownloadQuote(false);
    setCurrentForm({
      id: "",
      title: "",
      roomType: "",
      spaceType: "",
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
      totalAreaInput: undefined,
      useDimensions: false,
    });
    setCurrentDimensions([]);
    setErrors({});
    setEditingItem(null);
    setIsEditModalOpen(false);
    setEditForm({
      id: "",
      title: "",
      roomType: "",
      spaceType: "",
      lengthFeet: undefined,
      lengthInch: undefined,
      widthFeet: undefined,
      widthInch: undefined,
      totalAreaInput: undefined,
      useDimensions: true,
    });
    setEditDimensions([]);
    setEditErrors({});
    setTimeout(() => {
      roomTypeRef.current?.focus();
    }, 100);
  };

  // Helper function to convert tile size from "12x12" to "300x600MM" format
  const formatTileSize = (tileSize?: string): string => {
    if (!tileSize || tileSize === "-") return "-";
    const [wStr, hStr] = tileSize.split("x");
    const w = Number(wStr);
    const h = Number(hStr);
    if (!w || !h) return tileSize;
    // Convert inches to millimeters (1 inch = 25.4 mm)
    const wMM = Math.round(w * 25.4);
    const hMM = Math.round(h * 25.4);
    return `${w}x${h} in (${wMM}x${hMM} mm)`;
  };

  const openDownloadModal = async () => {
    if (!canDownloadQuote) return;
    setDownloadErrors({});
    setIsDownloadOpen(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      if (token) {
        const res = await axiosInstance.get("/v1/customer/get-current-profile");
        if (res?.data?.success && res?.data?.data) {
          const u = res.data.data;
          const name = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
          setCustomerName(name);
          setCustomerEmail(u.email || "");
          setCustomerMobile(u.mobile_number || "");
        }
      } else {
        // Not logged in; clear fields
        setCustomerName("");
        setCustomerEmail("");
        setCustomerMobile("");
      }
    } catch {
      // On failure, leave fields as-is
    }
  };

  const confirmAndDownload = async () => {
    const errs: Record<string, string> = {};
    if (!customerName?.trim()) errs.name = "Name is required";
    if (!customerEmail?.trim()) errs.email = "Email is required";
    if (!customerMobile?.trim()) errs.mobile = "Mobile Number is required";
    setDownloadErrors(errs);
    if (Object.keys(errs).length > 0) return;

    await generatePDF();
    setIsDownloadOpen(false);
  };

  const generatePDF = async () => {
    // Helper to load public image as data URL
    const loadImageAsDataURL = async (src: string) => {
      const absolute = src.startsWith("http")
        ? src
        : `${window.location.origin}${src.startsWith("/") ? "" : "/"}${src}`;
      const res = await fetch(absolute);
      const blob = await res.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
    };

    const doc = new jsPDF("p", "pt", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Helper to wrap header text within a column width and optionally force line breaks
    const drawHeader = (label: string, x: number, y: number, maxWidth: number) => {
      let printable = label;
      // Force a nice break for the long transport header
      if (/^Transport\s+Charges\s*\(\%\)/i.test(label)) {
        printable = "Transport\nCharges (%)";
      }
      const wrapped = doc.splitTextToSize(printable, Math.max(10, maxWidth));
      doc.text(wrapped as unknown as string[], x, y);
    };

    // // Watermark (light orange, simulated low opacity via very light color)
    // try {
    //   doc.setTextColor(255, 220, 180); // very light orange
    //   doc.setFont("helvetica", "bold");
    //   doc.setFontSize(80);
    //   // Centered watermark
    //   doc.text("BUILD MART", pageWidth / 2, pageHeight / 2, { align: "center", baseline: "middle", angle: 45 });
    //   // Reset text color to default (black)
    //   doc.setTextColor(0, 0, 0);
    // } catch {
    //   // Ignore if watermark fails
    // }

    const drawCustomerDetail = (
      label: string,
      value: string | null | undefined,
      startY: number
    ) => {
      const labelX = pageWidth - 210;
      const labelWidth = 70;
      const valueStartX = labelX + labelWidth + 6;
      const valueEndX = pageWidth - 24;
      const usableWidth = Math.max(60, valueEndX - valueStartX);
      const lineHeight = 12;

      doc.setFont("helvetica", "bold");
      doc.text(label, labelX, startY);

      doc.setFont("helvetica", "normal");
      const textValue = value?.trim() ? value : "-";
      const wrapped = doc.splitTextToSize(textValue, usableWidth);
      wrapped.forEach((line: string, index: number) => {
        doc.text(line, valueStartX, startY + index * lineHeight);
      });
      const consumed = lineHeight * Math.max(1, wrapped.length);
      return startY + consumed + 4; // small gap before next field
    };

    let y = 30;

    // Logo
    try {
      const logoData = await loadImageAsDataURL("/Logo.png");
      doc.addImage(logoData, "PNG", 24, y, 190, 45);
    } catch { }


    // Customer and Order Date / Time
    y += 20;
    // Customer details (if provided)
    doc.setFontSize(11);
    if (customerName || customerEmail || customerMobile) {
      y = drawCustomerDetail("Name:", customerName, y);
      y = drawCustomerDetail("Email:", customerEmail, y);
      y = drawCustomerDetail("Mobile:", customerMobile, y);
    }

    const now = new Date();
    doc.setFontSize(11);
    y = drawCustomerDetail(
      "Date & Time:",
      `${now.toLocaleDateString()} ${now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`,
      y
    );



    // Separator (reduced gap above divider)
    y += 20;
    doc.setDrawColor(200);
    doc.line(20, y, pageWidth - 20, y);


    // Report Title
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Tile Calculator Report by Build Mart", pageWidth / 2, y + 20, {
      align: "center",
    });

    // TABLE HEADER
    const tableTop = y + 50;
    const left = 24;
    const usableWidth = pageWidth - left - 24; // right margin 24
    // Column x positions and widths (with padding)
    const headerPadding = 4;
    // Auto-fit widths so all columns stay within the usable width
    // Proportions should sum close to 1.0
    const roomPct = 0.18;
    const spacePct = 0.15;
    const tilePct = 0.20;
    const areaPct = 0.16;
    const tilesPct = 0.15;
    const transportPct = 0.16;
    const pctSum = roomPct + spacePct + tilePct + areaPct + tilesPct + transportPct;
    const norm = usableWidth / pctSum;
    const roomW = Math.max(60, Math.floor(roomPct * norm));
    const spaceW = Math.max(60, Math.floor(spacePct * norm));
    const tileW = Math.max(80, Math.floor(tilePct * norm));
    const areaW = Math.max(60, Math.floor(areaPct * norm));
    const tilesW = Math.max(60, Math.floor(tilesPct * norm));
    const transportW = Math.max(60, Math.floor(transportPct * norm));

    const colRoom = left;
    const colSpace = colRoom + roomW;
    const colTile = colSpace + spaceW;
    const colGrout = colTile + tileW; // transport column placed after tile size
    const colArea = colGrout + transportW;
    const colTiles = colArea + areaW;


    // Draw header background with dark border
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setFillColor(245, 245, 245);
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    const headerTopY = tableTop - 16;
    const headerHeight = 36; // taller for wrapped labels
    const headerBottomY = headerTopY + headerHeight;
    doc.rect(left - 4, headerTopY, usableWidth + 8, headerHeight, "FD"); // Filled and Draw

    // Draw vertical lines for header
    doc.line(colSpace - 4, headerTopY, colSpace - 4, headerBottomY);
    doc.line(colTile - 4, headerTopY, colTile - 4, headerBottomY);
    doc.line(colGrout - 4, headerTopY, colGrout - 4, headerBottomY);
    doc.line(colArea - 4, headerTopY, colArea - 4, headerBottomY);
    doc.line(colTiles - 4, headerTopY, colTiles - 4, headerBottomY);

    // Header labels with wrapping
    drawHeader("Room Type", colRoom + headerPadding, tableTop, roomW - headerPadding * 2);
    drawHeader("Space Type", colSpace + headerPadding, tableTop, spaceW - headerPadding * 2);
    drawHeader("Tile Size", colTile + headerPadding, tableTop, tileW - headerPadding * 2);
    drawHeader("Transport Charges (%)", colGrout + headerPadding, tableTop, Math.max(10, usableWidth - (colGrout - left) - headerPadding));
    drawHeader("Total Area (sq.ft.)", colArea + headerPadding, tableTop, areaW - headerPadding * 2);
    drawHeader("Total Tiles (pieces)", colTiles + headerPadding, tableTop, tilesW - headerPadding * 2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    // Row sizing (increase this to add more padding)
    const rowHeight = 28;
    const rowTopOffset = Math.floor(rowHeight / 2);
    const rowBottomOffset = rowHeight - rowTopOffset;
    let rowY = headerBottomY + 8;

    // Safety: if groupedItemsArray not defined, avoid crash
    const groups = Array.isArray(groupedItemsArray) ? groupedItemsArray : [];

    groups.forEach((group) => {
      // reset per-group trackers
      const counters: Record<string, number> = {};

      // if group.items might be missing
      const items = Array.isArray(group.items) ? group.items : [];

      items.forEach((item) => {
        // compute values safely
        const area = calculateAreaForItem(item);
        const effectiveTileSize = item.tileSize || tileSize || "12x12";
        const formattedTileSize = formatTileSize(effectiveTileSize);
        const transportApplied = Boolean(item.addTransport);
        const transportPercent = typeof item.transportCharge === "number" ? item.transportCharge : undefined;

        const baseSpace = item.spaceType || group.spaceType || "-";

        // number duplicate space names: Wall, Wall 2, Wall 3...
        if (!counters[baseSpace]) {
          counters[baseSpace] = 1;
        } else {
          counters[baseSpace]++;
        }

        // Only add number if it's the second or more occurrence
        const spaceLabel = counters[baseSpace] > 0
          ? `${baseSpace} ${counters[baseSpace]}`
          : baseSpace;

        // Calculate tiles required using the same function as in the component
        const tilesRequired = calculateTilesForItem(item);

        // Draw row border with dark color (0 = black)
        doc.setDrawColor(0);
        doc.setLineWidth(0.5);
        // Draw sides and bottom only to avoid heavy line just under header
        // left side
        doc.line(left - 4, rowY - rowTopOffset, left - 4, rowY + rowBottomOffset);
        // right side
        doc.line(left - 4 + usableWidth + 8, rowY - rowTopOffset, left - 4 + usableWidth + 8, rowY + rowBottomOffset);
        // bottom
        doc.line(left - 4, rowY + rowBottomOffset, left - 4 + usableWidth + 8, rowY + rowBottomOffset);

        // Draw vertical lines between columns
        doc.line(colSpace - 4, rowY - rowTopOffset, colSpace - 4, rowY + rowBottomOffset);
        doc.line(colTile - 4, rowY - rowTopOffset, colTile - 4, rowY + rowBottomOffset);
        doc.line(colArea - 4, rowY - rowTopOffset, colArea - 4, rowY + rowBottomOffset);
        doc.line(colTiles - 4, rowY - rowTopOffset, colTiles - 4, rowY + rowBottomOffset);
        doc.line(colGrout - 4, rowY - rowTopOffset, colGrout - 4, rowY + rowBottomOffset);

        // Room Type printed for each item
        doc.text(group.roomType || "-", colRoom + headerPadding, rowY);

        // other cells
        doc.text(spaceLabel, colSpace + headerPadding, rowY);
        // Tile size on two lines: "<inches> in" and "(<mm> mm)"
        {
          (() => {
            const inchSplit = formattedTileSize.split(" in ");
            const firstLine = inchSplit.length > 1 ? `${inchSplit[0]} in` : formattedTileSize;
            const mmPart = (formattedTileSize.match(/\((.*?)\)/) || [])[0];
            const lines = mmPart ? [firstLine, mmPart] : [firstLine];
            doc.text(lines as unknown as string[], colTile + headerPadding, rowY);
          })()
        }
        // Transport column
        doc.text(
          transportApplied && typeof transportPercent === "number" ? `${transportPercent}%` : "-",
          colGrout + headerPadding,
          rowY
        );
        // numeric area aligned left as text
        doc.text(`${Number(area).toFixed(2)}`, colArea + headerPadding, rowY);
        doc.text(`${tilesRequired}`, colTiles + headerPadding, rowY);

        rowY += rowHeight;

        // simple page-break: if next row would go past printable area, add new page
        if (rowY > pageHeight - 80) {
          doc.addPage();
          rowY = 40; // reset below header area; you can re-render header if needed
        }
      });
    });

    // Summary below table
    let summaryY = rowY + 20;
    if (summaryY > pageHeight - 80) {
      doc.addPage();
      summaryY = 40;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Summary:", left, summaryY);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const bIndent = left + 12;
    // Bullet 1
    doc.circle(left + 3, summaryY + 12, 2, "F");
    doc.text(`Total Number of Tiles Required: ${totalTilesRequired} Tiles`, bIndent, summaryY + 14);
    // Bullet 2
    doc.circle(left + 3, summaryY + 28, 2, "F");
    doc.text(`Total Area: ${totalArea.toFixed(2)} Sq.ft.`, bIndent, summaryY + 30);

    // FOOTER
    const footerY = pageHeight - 40;
    doc.setDrawColor(220);
    doc.line(20, footerY - 10, pageWidth - 20, footerY - 10);
    doc.setFontSize(10);
    doc.text(
      "Thank you for shopping with Rathore Buildmart!",
      pageWidth / 2,
      footerY,
      { align: "center" }
    );
    doc.setFontSize(8);
    doc.text("For any queries, contact 7277331111", pageWidth / 2, footerY + 12, {
      align: "center",
    });

    doc.save(`Tile-Calculator-Report-${new Date().toISOString().split("T")[0]}.pdf`);
  };




  return (
    <section className="px-0 md:mx-5 lg:mx-20 py-2 mt-0 md:px-1 relative rounded-lg">
      <div className=" grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="p-4">
            <CardHeader>
              <h3 className="text-lg font-semibold">Room / Space Type</h3>
            </CardHeader>
            <CardContent>
              <div className="mb-4 bg-white p-4 rounded-lg border">
                <h4 className="font-medium mb-3">Add New Room/Space</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label>Room Type</label>
                    <Select
                      value={currentForm.roomType}
                      onValueChange={(val) => {
                        clearError("roomType");
                        setCurrentForm(prev => ({ ...prev, roomType: val }));
                      }}
                    >
                      <SelectTrigger
                        ref={roomTypeRef}
                        className={`w-full ${errors.roomType ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                      >
                        <SelectValue placeholder="Select Room Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Kitchen">Kitchen</SelectItem>
                        <SelectItem value="Bathroom">Bathroom</SelectItem>
                        <SelectItem value="Living Room">Living Room</SelectItem>
                        <SelectItem value="Bedroom">Bedroom</SelectItem>
                        <SelectItem value="Master Bedroom">Master Bedroom</SelectItem>
                        <SelectItem value="Outdoor">Outdoor</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.roomType && (
                      <p className="text-xs text-red-600 mt-1">{errors.roomType}</p>
                    )}
                  </div>
                  <div>
                    <label>Space Type</label>
                    <Select
                      value={currentForm.spaceType}
                      onValueChange={(val) => {
                        clearError("spaceType");
                        setCurrentForm(prev => ({ ...prev, spaceType: val }));
                      }}
                    >
                      <SelectTrigger
                        ref={spaceTypeRef}
                        className={`w-full ${errors.spaceType ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                      >
                        <SelectValue placeholder="Floor / Wall" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Floor">Floor</SelectItem>
                        <SelectItem value="Wall">Wall</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.spaceType && (
                      <p className="text-xs text-red-600 mt-1">{errors.spaceType}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* AREA INPUT */}
              <div className="mt-6 bg-white p-4 rounded-lg border">
                <h4 className="font-medium mb-3">Area to be Covered</h4>

                <div className="mb-4 border rounded p-4 bg-muted">
                  <div className="font-medium mb-3">
                    {currentForm.roomType || "Room"} ({currentForm.spaceType || "Space"})
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-3">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                        <label className="flex items-center gap-2">
                          <input
                            type="radio"
                            checked={!currentForm.useDimensions}
                            onChange={() =>
                              setCurrentForm(prev => ({ ...prev, useDimensions: false }))
                            }
                          />
                          <span className="text-sm">Use Total Area</span>
                        </label>

                        <label className="flex items-center gap-2 sm:ml-4">
                          <input
                            type="radio"
                            className="bg-white"
                            checked={currentForm.useDimensions}
                            onChange={() => {
                              setCurrentForm(prev => ({ ...prev, useDimensions: true }));
                              // Add first dimension by default
                              if (currentDimensions.length === 0) {
                                addDimension();
                              }
                            }}
                          />
                          <span className="text-sm">Use Dimensions</span>
                        </label>
                      </div>
                    </div>

                    {currentForm.useDimensions ? (
                      <>
                        {/* Multiple Dimensions Section */}
                        <div className="md:col-span-3">

                          {currentDimensions.map((dim, index) => (
                            <div key={dim.id} className="mb-4 p-4 bg-white border rounded-lg">
                              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
                                {/* Length Section */}
                                <div className="w-full md:flex-1">
                                  <label className="block mb-2 text-sm font-bold text-gray-800">
                                    Length
                                  </label>
                                  <div className="flex flex-col sm:flex-row gap-2">
                                    <Input
                                      ref={index === 0 ? lengthFeetRef : undefined}
                                      value={dim.lengthFeet ?? ""}
                                      onChange={(e) => {
                                        clearError(`lengthFeet_${index}`);
                                        updateDimension(dim.id, "lengthFeet", Number(e.target.value) || undefined);
                                      }}
                                      placeholder="Enter In Feet."
                                      className={`rounded ${errors[`lengthFeet_${index}`] ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                                    />
                                    <Input
                                      value={dim.lengthInch ?? ""}
                                      onChange={(e) =>
                                        updateDimension(dim.id, "lengthInch", Number(e.target.value) || undefined)
                                      }
                                      placeholder="Enter In Inch."
                                      className="rounded border-gray-300"
                                    />
                                  </div>
                                  {errors[`lengthFeet_${index}`] && (
                                    <p className="text-xs text-red-600 mt-1">{errors[`lengthFeet_${index}`]}</p>
                                  )}
                                </div>

                                {/* X Separator */}
                                <div className="hidden md:flex items-center justify-center">
                                  <span className="text-2xl font-bold text-gray-800">×</span>
                                </div>

                                {/* Width Section */}
                                <div className="w-full md:flex-1">
                                  <label className="block mb-2 text-sm font-bold text-gray-800">
                                    Width
                                  </label>
                                  <div className="flex flex-col sm:flex-row gap-2">
                                    <Input
                                      ref={index === 0 ? widthFeetRef : undefined}
                                      value={dim.widthFeet ?? ""}
                                      onChange={(e) => {
                                        clearError(`widthFeet_${index}`);
                                        updateDimension(dim.id, "widthFeet", Number(e.target.value) || undefined);
                                      }}
                                      placeholder="Enter In Feet."
                                      className={`rounded ${errors[`widthFeet_${index}`] ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                                    />
                                    <Input
                                      value={dim.widthInch ?? ""}
                                      onChange={(e) =>
                                        updateDimension(dim.id, "widthInch", Number(e.target.value) || undefined)
                                      }
                                      placeholder="Enter In Inch."
                                      className="rounded border-gray-300"
                                    />
                                  </div>
                                  {errors[`widthFeet_${index}`] && (
                                    <p className="text-xs text-red-600 mt-1">{errors[`widthFeet_${index}`]}</p>
                                  )}
                                </div>

                                {/* Delete Button */}
                                <div className="flex md:items-center self-end md:self-auto">
                                  <button
                                    type="button"
                                    onClick={() => removeDimension(dim.id)}
                                    className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                                    title="Remove this dimension"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                </div>
                              </div>

                              {/* Area Display */}
                              <div className="mt-3 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                <span className="font-medium">Area: </span>
                                {(() => {
                                  const length = feetDecimal(dim.lengthFeet, dim.lengthInch);
                                  const width = feetDecimal(dim.widthFeet, dim.widthInch);
                                  return (length * width).toFixed(2);
                                })()} Sq.ft
                              </div>
                            </div>
                          ))}



                          {errors.dimensions && (
                            <p className="text-xs text-red-600 mt-2">{errors.dimensions}</p>
                          )}

                          {/* Add More Button */}
                          <div className="flex justify-end mt-4">
                            <Button
                              type="button"
                              onClick={addDimension}
                              className="bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-300 rounded-lg px-4 py-2 flex items-center gap-2"
                            >
                              <span className="text-orange-500 font-bold">+</span>
                              Add More
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block mb-1 text-sm font-medium">
                          Total Area
                        </label>
                        <Input
                          ref={totalAreaRef}
                          value={currentForm.totalAreaInput ?? ""}
                          onChange={(e) => {
                            clearError("totalAreaInput");
                            setCurrentForm(prev => ({
                              ...prev,
                              totalAreaInput: Number(e.target.value) || undefined,
                            }));
                          }}
                          placeholder="Enter Total Area"
                          className={`bg-white ${editErrors.totalAreaInput ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        />
                        {errors.totalAreaInput && (
                          <p className="text-xs text-red-600 mt-1">{errors.totalAreaInput}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>


              </div>

              {/* TILE SIZE */}
              <div className="mt-6">
                <label>Tile Size</label>
                <Select value={tileSize} onValueChange={setTileSize}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select Tile Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12x12">12 x 12 (in)</SelectItem>
                    <SelectItem value="24x12">24 x 12 (in)</SelectItem>
                    <SelectItem value="24x24">24 x 24 (in)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* EXTRA CHARGES */}
              <div className="mt-4 bg-white border border-border p-4 rounded">
                <h2 className="text-semibold text-mono">Extra Charges</h2>
                <div className="flex items-center justify-between bg-muted rounded p-4 mt-5">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={addTransport}
                      onCheckedChange={(val) =>
                        setAddTransport(Boolean(val))
                      }
                    />
                    <div>
                      <div className="text-sm">Add Transport Charges</div>
                      <div className="text-xs text-gray-500">
                        (Optional)
                      </div>
                    </div>
                  </div>
                  <div>
                    <Select
                      value={String(transportCharge)}
                      onValueChange={(val) => setTransportCharge(Number(val))}
                    >
                      <SelectTrigger className="w-24">
                        <SelectValue>{transportCharge}%</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="10">10%</SelectItem>
                        <SelectItem value="15">15%</SelectItem>
                        <SelectItem value="20">20%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Button
                  variant="ghost"
                  onClick={handleAddMore}
                  className="w-full flex items-center justify-center text-muted-foreground gap-2 bg-white rounded-lg border border-border"
                >
                  Add More
                </Button>

                <Button
                  className="w-full flex items-center cursor-pointer justify-center bg-primary text-white hover:bg-primary/90"
                  onClick={handleCalculate}
                >
                  <Calculator size={16} /> Calculate Now
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Right: Summary panel */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 rounded-2xl overflow-hidden shadow-lg border border-gray-100">
            {/* Header */}
            <div className="bg-gradient-to-br from-primary to-orange-400 px-5 py-4 flex items-center gap-3">
              <div className="bg-white/20 rounded-xl p-2">
                <Calculator size={22} className="text-white" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">Total Calculation</h4>
                <p className="text-white/75 text-xs">{groupedItemsArray.length} room{groupedItemsArray.length !== 1 ? "s" : ""} added</p>
              </div>
            </div>

            <div className="bg-white px-4 py-4">
              {groupedItemsArray.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="bg-orange-50 rounded-full p-4 mb-3">
                    <Calculator size={28} className="text-primary/50" />
                  </div>
                  <p className="text-sm text-gray-400 font-medium">No rooms added yet</p>
                  <p className="text-xs text-gray-300 mt-1">Fill in the form and click Calculate Now</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {groupedItemsArray.map((group, groupIndex) => (
                    <div key={`${group.roomType}-${group.spaceType}`}
                      className="rounded-xl border border-gray-100 bg-gray-50 overflow-hidden"
                    >
                      {/* Group Header */}
                      <div className="flex items-center justify-between px-3 py-2.5 bg-white border-b border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex-shrink-0">
                            {groupIndex + 1}
                          </span>
                          <span className="text-sm font-semibold text-gray-800">{group.roomType}</span>
                          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-orange-50 text-orange-500 border border-orange-100">
                            {group.spaceType}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditModal(group.items[0])}
                            className="p-1 cursor-pointer text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                            title="Edit this group"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            onClick={() => handleRemoveGroup(group.roomType, group.spaceType)}
                            className="p-1 cursor-pointer text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
                            title="Delete this group"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Individual Dimensions */}
                      <div className="px-3 py-2 space-y-1.5">
                        {group.items.map((item, itemIndex) => (
                          <div key={item.id} className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">{item.spaceType} {itemIndex + 1}</span>
                            <span className="text-xs font-medium text-gray-700 bg-white border border-gray-100 rounded-full px-2 py-0.5">
                              {calculateAreaForItem(item).toFixed(2)} Sq.ft
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Group stat row */}
                      <div className="grid grid-cols-2 divide-x divide-gray-100 border-t border-gray-100">
                        <div className="px-3 py-2 text-center">
                          <p className="text-[10px] text-gray-400 mb-0.5">Total Tiles</p>
                          <p className="text-sm font-bold text-primary">{group.totalTiles}</p>
                          <p className="text-[9px] text-gray-400">pieces</p>
                        </div>
                        <div className="px-3 py-2 text-center">
                          <p className="text-[10px] text-gray-400 mb-0.5">Total Area</p>
                          <p className="text-sm font-bold text-primary">{group.totalArea.toFixed(2)}</p>
                          <p className="text-[9px] text-gray-400">Sq.ft</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Grand Total Summary */}
              {groupedItemsArray.length > 0 && (
                <div className="mt-4 rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-100 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Total Area Covered</span>
                    <span className="text-sm font-bold text-primary">{totalArea.toFixed(2)} Sq.ft</span>
                  </div>
                  <div className="h-px bg-orange-100" />
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Total Tiles Required</span>
                    <span className="text-sm font-bold text-primary">{totalTilesRequired} pieces</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-4 space-y-2">
                <button
                  onClick={handleReset}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 text-sm font-medium transition-colors cursor-pointer"
                >
                  <RotateCcw size={15} /> Reset Calculator
                </button>
                <button
                  onClick={openDownloadModal}
                  disabled={!canDownloadQuote}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold transition-all ${canDownloadQuote
                      ? "bg-gradient-to-r from-primary to-orange-400 hover:shadow-md hover:shadow-orange-200 cursor-pointer"
                      : "bg-gray-200 text-gray-400 cursor-not-allowed"
                    }`}
                >
                  <Download size={15} /> Download Quote
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}

      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="w-full sm:max-w-3xl bg-white max-h-[90vh] overflow-y-auto no-scrollbar">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Edit Room/Space</span>
              {/* <button
                onClick={closeEditModal}
                className="p-1 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button> */}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Room Type and Space Type */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Room Type</label>
                <Select
                  value={editForm.roomType}
                  onValueChange={(val) => {
                    clearEditError("roomType");
                    setEditForm(prev => ({ ...prev, roomType: val }));
                  }}
                >
                  <SelectTrigger className={`w-full ${editErrors.roomType ? "border-red-500 focus-visible:ring-red-500" : ""}`}>
                    <SelectValue placeholder="Select Room Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Kitchen">Kitchen</SelectItem>
                    <SelectItem value="Bathroom">Bathroom</SelectItem>
                    <SelectItem value="Living Room">Living Room</SelectItem>
                    <SelectItem value="Bedroom">Bedroom</SelectItem>
                    <SelectItem value="Master Bedroom">Master Bedroom</SelectItem>
                    <SelectItem value="Outdoor">Outdoor</SelectItem>
                  </SelectContent>
                </Select>
                {editErrors.roomType && (
                  <p className="text-xs text-red-600 mt-1">{editErrors.roomType}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Space Type</label>
                <Select
                  value={editForm.spaceType}
                  onValueChange={(val) => {
                    clearEditError("spaceType");
                    setEditForm(prev => ({ ...prev, spaceType: val }));
                  }}
                >
                  <SelectTrigger className={`w-full ${editErrors.spaceType ? "border-red-500 focus-visible:ring-red-500" : ""}`}>
                    <SelectValue placeholder="Floor / Wall" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Floor">Floor</SelectItem>
                    <SelectItem value="Wall">Wall</SelectItem>
                  </SelectContent>
                </Select>
                {editErrors.spaceType && (
                  <p className="text-xs text-red-600 mt-1">{editErrors.spaceType}</p>
                )}
              </div>
            </div>

            {/* Area Input Method */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium mb-3">Area to be Covered</h4>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 mb-4">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={!editForm.useDimensions}
                    onChange={() => setEditForm(prev => ({ ...prev, useDimensions: false }))}
                  />
                  <span className="text-sm">Use Total Area</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={editForm.useDimensions}
                    onChange={() => {
                      setEditForm(prev => ({ ...prev, useDimensions: true }));
                      if (editDimensions.length === 0) {
                        addEditDimension();
                      }
                    }}
                  />
                  <span className="text-sm">Use Dimensions</span>
                </label>
              </div>

              {editForm.useDimensions ? (
                <div>
                  {editDimensions.map((dim, index) => (
                    <div key={dim.id} className="mb-4 p-4 bg-white border rounded-lg">
                      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
                        {/* Length Section */}
                        <div className="w-full md:flex-1">
                          <label className="block mb-2 text-sm font-bold text-gray-800">
                            Length
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                              value={dim.lengthFeet ?? ""}
                              onChange={(e) => {
                                clearEditError(`lengthFeet_${index}`);
                                updateEditDimension(dim.id, "lengthFeet", Number(e.target.value) || undefined);
                              }}
                              placeholder="Enter In Feet."
                              className={`rounded ${editErrors[`lengthFeet_${index}`] ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                            />
                            <Input
                              value={dim.lengthInch ?? ""}
                              onChange={(e) =>
                                updateEditDimension(dim.id, "lengthInch", Number(e.target.value) || undefined)
                              }
                              placeholder="Enter In Inch."
                              className="rounded border-gray-300"
                            />
                          </div>
                          {editErrors[`lengthFeet_${index}`] && (
                            <p className="text-xs text-red-600 mt-1">{editErrors[`lengthFeet_${index}`]}</p>
                          )}
                        </div>

                        {/* X Separator */}
                        <div className="hidden md:flex items-center justify-center">
                          <span className="text-2xl font-bold text-gray-800">×</span>
                        </div>

                        {/* Width Section */}
                        <div className="w-full md:flex-1">
                          <label className="block mb-2 text-sm font-bold text-gray-800">
                            Width
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <Input
                              value={dim.widthFeet ?? ""}
                              onChange={(e) => {
                                clearEditError(`widthFeet_${index}`);
                                updateEditDimension(dim.id, "widthFeet", Number(e.target.value) || undefined);
                              }}
                              placeholder="Enter In Feet."
                              className={`rounded ${editErrors[`widthFeet_${index}`] ? "border-red-500 focus-visible:ring-red-500" : "border-gray-300"}`}
                            />
                            <Input
                              value={dim.widthInch ?? ""}
                              onChange={(e) =>
                                updateEditDimension(dim.id, "widthInch", Number(e.target.value) || undefined)
                              }
                              placeholder="Enter In Inch."
                              className="rounded border-gray-300"
                            />
                          </div>
                          {editErrors[`widthFeet_${index}`] && (
                            <p className="text-xs text-red-600 mt-1">{editErrors[`widthFeet_${index}`]}</p>
                          )}
                        </div>

                        {/* Delete Button */}
                        <div className="flex md:items-center self-end md:self-auto">
                          <button
                            type="button"
                            onClick={() => removeEditDimension(dim.id)}
                            className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                            title="Remove this dimension"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>

                      {/* Area Display */}
                      <div className="mt-3 text-sm text-gray-600 bg-gray-50 p-2 rounded">
                        <span className="font-medium">Area: </span>
                        {(() => {
                          const length = feetDecimal(dim.lengthFeet, dim.lengthInch);
                          const width = feetDecimal(dim.widthFeet, dim.widthInch);
                          return (length * width).toFixed(2);
                        })()} Sq.ft
                      </div>
                    </div>
                  ))}

                  {editErrors.dimensions && (
                    <p className="text-xs text-red-600 mt-2">{editErrors.dimensions}</p>
                  )}

                  {/* Add More Button */}
                  <div className="flex justify-end mt-4">
                    <Button
                      type="button"
                      onClick={addEditDimension}
                      className="bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-300 rounded-lg px-4 py-2 flex items-center gap-2"
                    >
                      <span className="text-orange-500 font-bold">+</span>
                      Add More
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block mb-1 text-sm font-medium">
                    Total Area
                  </label>
                  <div className="bg-white">
                    <Input
                      value={editForm.totalAreaInput ?? ""}
                      onChange={(e) => {
                        clearEditError("totalAreaInput");
                        setEditForm(prev => ({
                          ...prev,
                          totalAreaInput: Number(e.target.value) || undefined,
                        }));
                      }}
                      placeholder="Enter Total Area"
                      className={`bg-white ${editErrors.totalAreaInput ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                    />
                  </div>
                  {editErrors.totalAreaInput && (
                    <p className="text-xs text-red-600 mt-1">{editErrors.totalAreaInput}</p>
                  )}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Tile Size</label>
              <Select
                value={editForm.tileSize || ""}
                onValueChange={(val) => setEditForm(prev => ({ ...prev, tileSize: val }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Tile Size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="12x12">12 x 12 (in)</SelectItem>
                  <SelectItem value="24x12">24 x 12 (in)</SelectItem>
                  <SelectItem value="24x24">24 x 24 (in)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Edit: Tile Size and Extra Charges (per group) */}
            <div className=" p-4 rounded-lg border border-border ">
              <h4 className="font-medium mb-3"> Extra Charges</h4>
              <div className="grid grid-cols-1 md:grid-cols-1 gap-4 rounded-lg p-4">

                <div className="bg-muted rounded border p-3">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={Boolean(editForm.addTransport)}
                        onCheckedChange={(val) =>
                          setEditForm(prev => ({ ...prev, addTransport: Boolean(val) }))
                        }
                      />
                      <div className="text-sm">Add Transport Charges</div>
                    </div>
                    <div>
                      <Select
                        value={String(editForm.transportCharge ?? 20)}
                        onValueChange={(val) =>
                          setEditForm(prev => ({ ...prev, transportCharge: Number(val) }))
                        }
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue>{editForm.transportCharge ?? 20}%</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10%</SelectItem>
                          <SelectItem value="15">15%</SelectItem>
                          <SelectItem value="20">20%</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
              {/* <p className="text-xs text-gray-500 mt-2">
                These settings will apply to all items in this room/space group.
              </p> */}
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={closeEditModal}
                className="px-6"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                className="px-6 bg-primary text-white hover:bg-primary/90"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Download Quote Modal */}
      <Dialog open={isDownloadOpen} onOpenChange={setIsDownloadOpen}>
        <DialogContent className="w-full sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>Download Quote</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <Input
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setDownloadErrors(prev => ({ ...prev, name: "" }));
                }}
                placeholder="Enter your name"
                className={downloadErrors.name ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              {downloadErrors.name && <p className="text-xs text-red-600 mt-1">{downloadErrors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email ID</label>
              <Input
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  setDownloadErrors(prev => ({ ...prev, email: "" }));
                }}
                placeholder="Enter your email id"
                className={downloadErrors.email ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              {downloadErrors.email && <p className="text-xs text-red-600 mt-1">{downloadErrors.email}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Mobile Number</label>
              <Input
                value={customerMobile}
                onChange={(e) => {
                  setCustomerMobile(e.target.value);
                  setDownloadErrors(prev => ({ ...prev, mobile: "" }));
                }}
                placeholder="Enter your Mobile Number"
                className={downloadErrors.mobile ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              {downloadErrors.mobile && <p className="text-xs text-red-600 mt-1">{downloadErrors.mobile}</p>}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setIsDownloadOpen(false)}>
                Cancel
              </Button>
              <Button className="bg-primary cursor-pointer text-white hover:bg-primary/90" onClick={confirmAndDownload}>
                Download Quote
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
