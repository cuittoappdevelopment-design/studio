export type Action = {
  name: string;
  defaultPermissions: {
    admin: boolean;
    supervisor: boolean;
    admin_clerk: boolean;
  };
};

export function getAvailableActions(): Action[] {
  return [
    { name: 'Add Course', defaultPermissions: { admin: true, supervisor: true, admin_clerk: false } },
    { name: 'Edit Course', defaultPermissions: { admin: true, supervisor: true, admin_clerk: false } },
    { name: 'Delete Course', defaultPermissions: { admin: true, supervisor: false, admin_clerk: false } },
    { name: 'Add Class', defaultPermissions: { admin: true, supervisor: true, admin_clerk: true } },
    { name: 'Edit Class', defaultPermissions: { admin: true, supervisor: true, admin_clerk: true } },
    { name: 'Delete Class', defaultPermissions: { admin: true, supervisor: false, admin_clerk: false } },
    { name: 'Delete Student', defaultPermissions: { admin: true, supervisor: false, admin_clerk: false } },
    { name: 'Add Payment', defaultPermissions: { admin: true, supervisor: false, admin_clerk: false } },
    { name: 'Allocate Payment', defaultPermissions: { admin: true, supervisor: false, admin_clerk: false } },
  ];
}
