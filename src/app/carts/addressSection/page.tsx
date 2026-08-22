"use client";
import { Trash2, Edit2, Plus } from "lucide-react";

type Address = {
  id: number;
  label: string;
  address: string;
  city: string;
  gst: string;
  phone: string;
  default: boolean;
};

type SavedAddressListProps = {
  title: string;
  addresses: Address[];
  type: "delivery" | "billing";
  onAddNew: (type: "delivery" | "billing") => void;
  onEdit: (address: Address, type: "delivery" | "billing") => void;
  onDelete: (address: Address, type: "delivery" | "billing") => void;
  onSetDefault: (id: number, type: "delivery" | "billing") => void;
};

export default function SavedAddressList({
  title,
  addresses = [],
  type,
  onAddNew,
  onEdit,
  onDelete,
  onSetDefault,
}: SavedAddressListProps) {
  return (
    <section className="bg-white relative w-full p-2 mb-6 rounded-lg ">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg text-mono font-semibold">{title}</h2>
        <button
          onClick={() => onAddNew(type)}
          className="flex text-sans cursor-pointer items-center gap-2 text-sm border border-primary text-primary px-3 py-2 rounded-md hover:bg-primary/90 hover:text-white transition"
        >
          <Plus size={18} />
          Add New Address
        </button>
      </div>

      {/* List */}
      <div className="space-y-3 max-h-[400px] overflow-y-auto scrollbar-hidden no-scrollbar">
        {addresses?.map((addr) => (
          <div
            key={addr.id}
            className={`flex justify-between items-start p-4 border rounded-lg`}
          >
            <div className="flex gap-2 items-start">
              <div className="pt-1.3">
                <input
                  type="radio"
                  checked={addr.default}
                  onChange={() => onSetDefault(addr.id, type)}
                  name={type}
                  className="w-4 h-4 accent-primary border border-primary cursor-pointer focus:ring-0"
                />
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-bold text-[#1F2A37] text-lg leading-tight">
                    {addr.label}
                  </span>
                  {addr.default && (
                    <span className="text-[10px] bg-orange-50 text-orange-600 font-bold px-2 py-0.5 rounded-full border border-orange-100 uppercase tracking-tight">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-sm text-mono text-muted-foreground">
                  {addr.address}
                </p>
                <p className="text-sm text-mono text-muted-foreground">
                  {addr.city}
                </p>
                <p className="text-sm text-mono text-muted-foreground">
                  GST No. {addr.gst}
                </p>
                <p className="text-sm text-mono text-muted-foreground">
                  {addr.phone}
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => onEdit(addr, type)}
                className="flex text-sans cursor-pointer items-center gap-2 text-sm  text-primary px-3 py-2 rounded-md hover:bg-primary/90 hover:text-white transition"
              >
                <Edit2 size={16} />

              </button>
              <button
                onClick={() => onDelete(addr, type)}
                className="flex text-sans cursor-pointer items-center gap-2 text-sm  text-red-500 px-3 py-2 rounded-md hover:bg-red-500 hover:text-white transition"
              >
                <Trash2 size={16} />

              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
