export interface LuaChon {
  id: string;
  noi_dung: string;
}

export interface CauHoi {
  so_cau: number;
  id: string;
  phan: "A" | "B";
  so_nhom: number;
  ten_nhom: string;
  cau_hoi: string;
  nhan: string[];
  code: string[] | null;
  lua_chon: LuaChon[];
  dap_an: string;
  giai_thich: string | null;
  giai_thich_letter: string | null;
  nguon: string | null;
}

export interface Nhom {
  so_nhom: number;
  ten_nhom: string;
  part: "A" | "B";
  tu_cau: number;
  den_cau: number;
  nguon?: string;
}

export interface BoDe {
  meta: {
    ten_bo: string;
    mon: string;
    nguon: string;
    tong_cau: number;
    so_nhom: number;
    giao_trinh: string;
  };
  nhom: Nhom[];
  cau_hoi: CauHoi[];
}

/** Một phương án đã được xếp lại vị trí và gán nhãn A/B/C/D mới. */
export interface LuaChonHienThi extends LuaChon {
  label: string;
}

export interface CauDaChuanBi {
  cau: CauHoi;
  lua_chon: LuaChonHienThi[];
  dap_an_label: string;
}

export type Scope =
  | { kind: "all" }
  | { kind: "part"; part: "A" | "B" }
  | { kind: "nhom"; so_nhom: number };

export interface SessionConfig {
  scope: Scope;
  soCau: number;
  xaoCau: boolean;
  canBangDapAn: boolean;
  /** Danh sách câu chỉ định (dùng cho "Ôn câu sai"); bỏ trống = lấy theo scope. */
  chiCau?: number[];
}

export interface PhienLam {
  config: SessionConfig;
  items: CauDaChuanBi[];
  index: number;
  luaChon: Record<number, string | null>;
  batDau: number;
}
