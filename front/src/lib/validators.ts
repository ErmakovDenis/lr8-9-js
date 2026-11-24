export function validateName(value: string): string | null {
  const name = value.trim();
  if (name.length < 2) return "Минимум 2 символа";
  if (name.length > 60) return "Максимум 60 символов";
  return null;
}

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Укажите email";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Некорректный email";
  return null;
}

export function validatePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) {
    return "Укажите телефон (10–15 цифр)";
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (value.length < 8) return "Минимум 8 символов";
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return "Нужны буквы и цифры";
  }
  return null;
}

export function validateCode(value: string): string | null {
  if (!/^\d{6}$/.test(value.trim())) return "Код из 6 цифр";
  return null;
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 11 && digits.startsWith("7")) {
    return `+${digits}`;
  }
  if (digits.length === 10) {
    return `+7${digits}`;
  }
  return digits ? `+${digits}` : "";
}
