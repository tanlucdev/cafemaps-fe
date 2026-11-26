export const DEFAULT_PROVINCE = "ho-chi-minh";
export const FORMER_PROVINCES = [["quang-nam", "Quảng Nam cũ", "49", "da-nang"]] as const;

export const PROVINCES = [
  ["ha-noi", "Hà Nội", "01"],
  ["cao-bang", "Cao Bằng", "04"],
  ["tuyen-quang", "Tuyên Quang", "08"],
  ["lao-cai", "Lào Cai", "10"],
  ["dien-bien", "Điện Biên", "11"],
  ["lai-chau", "Lai Châu", "12"],
  ["son-la", "Sơn La", "14"],
  ["lang-son", "Lạng Sơn", "20"],
  ["quang-ninh", "Quảng Ninh", "22"],
  ["thai-nguyen", "Thái Nguyên", "19"],
  ["bac-ninh", "Bắc Ninh", "24"],
  ["phu-tho", "Phú Thọ", "25"],
  ["hai-phong", "Hải Phòng", "31"],
  ["hung-yen", "Hưng Yên", "33"],
  ["ninh-binh", "Ninh Bình", "35"],
  ["thanh-hoa", "Thanh Hóa", "38"],
  ["nghe-an", "Nghệ An", "40"],
  ["ha-tinh", "Hà Tĩnh", "42"],
  ["quang-tri", "Quảng Trị", "45"],
  ["hue", "Huế", "46"],
  ["da-nang", "Đà Nẵng", "48"],
  ["quang-ngai", "Quảng Ngãi", "51"],
  ["gia-lai", "Gia Lai", "52"],
  ["khanh-hoa", "Khánh Hòa", "56"],
  ["dak-lak", "Đắk Lắk", "66"],
  ["lam-dong", "Lâm Đồng", "68"],
  ["dong-nai", "Đồng Nai", "75"],
  ["ho-chi-minh", "TP.HCM", "79"],
  ["tay-ninh", "Tây Ninh", "80"],
  ["vinh-long", "Vĩnh Long", "86"],
  ["dong-thap", "Đồng Tháp", "87"],
  ["an-giang", "An Giang", "89"],
  ["can-tho", "Cần Thơ", "92"],
  ["ca-mau", "Cà Mau", "96"],
] as const;

export function provinceCodeForSlug(slug: string | null | undefined) {
  return PROVINCES.find(([value]) => value === slug)?.[2];
}

export function formerProvinceCodeForSlug(slug?: string, province?: string) {
  return FORMER_PROVINCES.find(([value, , , parent]) => value === slug && parent === province)?.[2];
}
