import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";

export interface Contact {
  id: string;
  name: string;
  phone?: string;
  notes?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  contactId: string;
  type: "debit" | "credit";
  amount: number;
  description: string;
  date: string;
  createdAt: string;
}

export interface AppData {
  contacts: Contact[];
  transactions: Transaction[];
  exportDate: string;
}

const CONTACTS_KEY = "daftar_contacts";
const TRANSACTIONS_KEY = "daftar_transactions";

export async function getContacts(): Promise<Contact[]> {
  const data = await AsyncStorage.getItem(CONTACTS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function saveContacts(contacts: Contact[]): Promise<void> {
  await AsyncStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
}

export async function addContact(contact: Omit<Contact, "id" | "createdAt">): Promise<Contact> {
  const contacts = await getContacts();
  const newContact: Contact = {
    ...contact,
    id: Crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  contacts.push(newContact);
  await saveContacts(contacts);
  return newContact;
}

export async function updateContact(id: string, updates: Partial<Contact>): Promise<Contact | null> {
  const contacts = await getContacts();
  const index = contacts.findIndex((c) => c.id === id);
  if (index === -1) return null;
  contacts[index] = { ...contacts[index], ...updates };
  await saveContacts(contacts);
  return contacts[index];
}

export async function deleteContact(id: string): Promise<void> {
  const contacts = await getContacts();
  await saveContacts(contacts.filter((c) => c.id !== id));
  const transactions = await getTransactions();
  await saveTransactions(transactions.filter((t) => t.contactId !== id));
}

export async function getTransactions(): Promise<Transaction[]> {
  const data = await AsyncStorage.getItem(TRANSACTIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  await AsyncStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
}

export async function addTransaction(transaction: Omit<Transaction, "id" | "createdAt">): Promise<Transaction> {
  const transactions = await getTransactions();
  const newTransaction: Transaction = {
    ...transaction,
    id: Crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  transactions.push(newTransaction);
  await saveTransactions(transactions);
  return newTransaction;
}

export async function updateTransaction(
  id: string,
  updates: Partial<Omit<Transaction, "id" | "createdAt">>
): Promise<Transaction | null> {
  const transactions = await getTransactions();
  const index = transactions.findIndex((t) => t.id === id);
  if (index === -1) return null;
  transactions[index] = { ...transactions[index], ...updates };
  await saveTransactions(transactions);
  return transactions[index];
}

export async function deleteTransaction(id: string): Promise<void> {
  const transactions = await getTransactions();
  await saveTransactions(transactions.filter((t) => t.id !== id));
}

export async function getContactTransactions(contactId: string): Promise<Transaction[]> {
  const transactions = await getTransactions();
  return transactions
    .filter((t) => t.contactId === contactId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getContactBalance(transactions: Transaction[]): number {
  return transactions.reduce((acc, t) => {
    return t.type === "debit" ? acc + t.amount : acc - t.amount;
  }, 0);
}

export async function exportData(): Promise<AppData> {
  const contacts = await getContacts();
  const transactions = await getTransactions();
  return {
    contacts,
    transactions,
    exportDate: new Date().toISOString(),
  };
}

export async function importData(data: AppData): Promise<void> {
  await saveContacts(data.contacts || []);
  await saveTransactions(data.transactions || []);
}

export async function clearAllData(): Promise<void> {
  await AsyncStorage.multiRemove([CONTACTS_KEY, TRANSACTIONS_KEY]);
}
