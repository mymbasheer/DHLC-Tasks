export interface UserPermissions {
  canCreateTasks: boolean;
  canManageUsers?: boolean;
  canManageDepartments?: boolean;
  canViewReports?: boolean;
  canExportReports?: boolean;
  canViewPerformance?: boolean;
  canViewMap?: boolean;
  canDeleteTasks?: boolean;
  canBroadcast?: boolean;
}

export interface DepartmentClient {
  clientId: string;
  name: string;
  phone?: string;
  email?: string;
  company?: string;
  notes?: string;
  createdAt?: string;
}

export interface Department {
  departmentId: string;
  departmentName: string;
  description?: string;
  createdAt: string;
  clients?: DepartmentClient[];
}

export interface User {
  uid: string;
  name: string;
  email: string;
  role: string;
  permissions: UserPermissions;
  status: 'Active' | 'Suspended';
  updatedAt?: string;
  mobileNumber?: string;
  departmentId?: string;
  departmentName?: string;
  departmentIds?: string[];
  departmentNames?: string[];
  createdAt?: string;
}

export interface Comment {
  commentId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  text?: string;
  voiceUrl?: string;
  imageUrl?: string;
  videoUrl?: string;
  createdAt: string;
}

export interface TransferLog {
  fromId: string;
  fromName: string;
  fromType?: 'personal' | 'group';
  toId: string;
  toName: string;
  toType?: 'personal' | 'group';
  timestamp: string;
  reason?: string;
}

export interface AuditLog {
  logId: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  details?: string;
}

export interface ChecklistItem {
  itemId: string;
  title: string;
  completed: boolean;
}

export interface TaskClientDetails {
  isClientRelated?: boolean;
  clientName?: string;
  clientPhone?: string;
  location?: string;
}

export interface Task {
  taskId: string;
  taskTitle: string;
  taskType: string;
  assignmentType?: 'personal' | 'group';
  assignedTo: string;
  assignedToName: string;
  assignedDepartmentId?: string;
  assignedDepartmentName?: string;
  createdBy: string;
  status: 'Pending' | 'In_Progress' | 'Completed' | 'Suspended' | 'Cancelled';
  urgency: 'Low' | 'Medium' | 'High' | 'Critical';
  dueDate: string;
  comments: Comment[];
  lastReadTimestamps: Record<string, string>;
  createdAt: string;
  dateKey: string;
  updatedAt: string;
  completedAt?: string | null;
  suspendedUntil?: string;
  postponedTill?: string;
  actionReason?: string;
  transferHistory?: TransferLog[];
  auditTrail?: AuditLog[];
  checklist?: ChecklistItem[];
  createdLocation?: { latitude: number; longitude: number; accuracy?: number; timestamp: string; cityName?: string } | null;
  assigneeOpenLocation?: { latitude: number; longitude: number; accuracy?: number; timestamp: string; cityName?: string } | null;
  lastOpenedLocation?: { latitude: number; longitude: number; accuracy?: number; timestamp: string; userId: string; userName: string; cityName?: string } | null;
  reminderAt?: string;
  reminderAlerted?: boolean;
  reminderHours?: string;
  reminderHoursCustom?: string;
  lastReminderAlertedAt?: string;
  taskMessage?: string;
  taskVoiceUrl?: string;
  taskImageUrl?: string;
  clientDetails?: TaskClientDetails;
}

export interface TaskType {
  typeId: string;
  typeName: string;
}

export interface Invitation {
  inviteToken: string;
  email: string;
  name: string;
  assignedRole: string;
  expiresAt: string;
  status: 'Pending' | 'Used';
  mobileNumber?: string;
  createdBy?: string;
}
