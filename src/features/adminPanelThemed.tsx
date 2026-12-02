import React from 'react';
import { ChevronLeft, Users, Shield, Activity, Link, Search, XCircle } from '../icons';

interface User {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  disabled_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
}

interface AdminPanelProps {
  onClose: () => void;
  currentUser: any;
  profiles: any[];
  parentLinks: any[];
  students: any[];
  getAllUsers: (filters?: any) => Promise<User[]>;
  promoteToAdmin: (userId: string, role: 'admin' | 'super_admin') => Promise<any>;
  revokeAdmin: (userId: string, newRole?: string) => Promise<any>;
  toggleAccountStatus: (userId: string, disable: boolean) => Promise<any>;
  changeUserRole: (userId: string, newRole: string) => Promise<any>;
  getActivityHistory: (filters?: any) => Promise<any[]>;
  generateLinkingCode: (studentId: string) => Promise<string>;
  revokeLinkingCode: (codeId: string) => Promise<boolean>;
  manualLinkParentStudent: (parentId: string, studentId: string) => Promise<boolean>;
  removeParentStudentLink: (parentId: string, studentId: string) => Promise<boolean>;
  getActiveLinkingCodes: (studentId: string) => Promise<any[]>;
}

type Section = 'users' | 'parents' | 'admins' | 'activity';

export function AdminPanelView(props: AdminPanelProps) {
  const {
    onClose,
    currentUser,
    profiles,
    parentLinks,
    students,
    manualLinkParentStudent,
    removeParentStudentLink,
    getAllUsers,
  } = props;

  const [activeSection, setActiveSection] = React.useState<Section>('parents');
  const [users, setUsers] = React.useState<User[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'disabled'>('all');
  const [mounted, setMounted] = React.useState(false);

  const currentProfile = profiles.find((p) => p.id === currentUser?.id);
  const isAdmin = currentProfile?.role === 'admin' || currentProfile?.role === 'super_admin';
  const isSuperAdmin = currentProfile?.role === 'super_admin';

  React.useEffect(() => {
    setTimeout(() => setMounted(true), 50);
  }, []);

  React.useEffect(() => {
    if (activeSection === 'parents') {
      loadParents();
    } else if (activeSection === 'users') {
      loadUsers();
    }
  }, [activeSection, searchTerm, roleFilter, statusFilter]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const filters: any = { 
        search: searchTerm || undefined 
      };
      
      if (roleFilter && roleFilter !== 'all') {
        filters.role = roleFilter;
      }
      
      if (statusFilter !== 'all') {
        filters.disabled = statusFilter === 'disabled';
      }
      
      const data = await getAllUsers(filters);
      // Exclude admins from user accounts view
      setUsers(data.filter((u) => u.role !== 'admin' && u.role !== 'super_admin'));
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadParents = async () => {
    setLoading(true);
    try {
      const filters: any = { 
        role: 'parent',
        search: searchTerm || undefined 
      };
      const data = await getAllUsers(filters);
      setUsers(data);
    } catch (error) {
      console.error('Failed to load users:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6" style={{ background: 'var(--ack-bg)' }}>
        <div 
          className="max-w-md w-full text-center p-8 rounded-2xl"
          style={{
            background: 'var(--ack-card)',
            backdropFilter: 'blur(26px) saturate(1.7)',
            WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
            border: '1px solid var(--ack-glass-border)',
            transform: mounted ? 'scale(1)' : 'scale(0.95)',
            opacity: mounted ? 1 : 0,
            transition: 'all 400ms cubic-bezier(0.22, 1, 0.36, 1)'
          }}
        >
          <div 
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: 'var(--ack-surface-2)' }}
          >
            <Shield size={28} style={{ color: 'var(--ack-heading)' }} />
          </div>
          <h2 className="text-xl font-semibold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
            Access Denied
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--ack-muted)' }}>
            You don't have permission to access the admin panel.
          </p>
          <button
            onClick={onClose}
            className="w-full px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all"
            style={{ background: 'var(--ack-primary, #1F5EFF)' }}
          >
            Return to Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh" style={{ background: 'var(--ack-bg)' }}>
      <div 
        className="ios-screen-in max-w-7xl mx-auto p-4 sm:p-6"
        style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(6px)',
          transition: 'all 400ms cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        {/* Header */}
        <div 
          className="rounded-2xl p-4 sm:p-6 mb-4"
          style={{
            background: 'var(--ack-card)',
            backdropFilter: 'blur(26px) saturate(1.7)',
            WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
            border: '1px solid var(--ack-glass-border)'
          }}
        >
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={onClose}
              className="flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-medium"
              style={{ 
                background: 'var(--ack-surface-2)',
                color: 'var(--ack-text)'
              }}
            >
              <ChevronLeft size={18} />
              <span className="hidden sm:inline">Back</span>
            </button>
            
            <div className="flex-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold ack-grad-text" style={{ fontFamily: 'Poppins, sans-serif' }}>
                Admin Panel
              </h1>
              <p className="text-xs sm:text-sm hidden sm:block" style={{ color: 'var(--ack-muted)' }}>
                Manage users and permissions
              </p>
            </div>
            
            {isSuperAdmin && (
              <div 
                className="px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide"
                style={{ 
                  background: 'linear-gradient(135deg, #1F5EFF 0%, #6B8CFF 100%)',
                  color: 'white'
                }}
              >
                Super Admin
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div 
          className="rounded-2xl p-2 mb-4"
          style={{
            background: 'var(--ack-card)',
            backdropFilter: 'blur(26px) saturate(1.7)',
            WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
            border: '1px solid var(--ack-glass-border)'
          }}
        >
          <div className="flex flex-col sm:flex-row gap-2">
            {['users', 'parents', ...(isSuperAdmin ? ['admins'] : []), 'activity'].map((section) => {
              const isActive = activeSection === section;
              const Icon = section === 'users' ? Users : section === 'parents' ? Link : section === 'admins' ? Shield : Activity;
              const label = section.charAt(0).toUpperCase() + section.slice(1);
              
              return (
                <button
                  key={section}
                  onClick={() => setActiveSection(section as Section)}
                  className="flex items-center justify-center sm:justify-start gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm flex-1"
                  style={{
                    background: isActive ? 'var(--ack-surface-2)' : 'transparent',
                    color: isActive ? 'var(--ack-heading)' : 'var(--ack-muted)'
                  }}
                >
                  <Icon size={18} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div 
          className="rounded-2xl p-4 sm:p-6 min-h-[60vh]"
          style={{
            background: 'var(--ack-card)',
            backdropFilter: 'blur(26px) saturate(1.7)',
            WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
            border: '1px solid var(--ack-glass-border)'
          }}
        >
          {activeSection === 'users' && (
            <UserAccountsSection
              users={users}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              onChangeRole={props.changeUserRole}
              onToggleStatus={props.toggleAccountStatus}
              onReload={loadUsers}
            />
          )}
          
          {activeSection === 'parents' && (
            <ParentManagementSection
              users={users}
              loading={loading}
              searchTerm={searchTerm}
              setSearchTerm={setSearchTerm}
              parentLinks={parentLinks}
              students={students}
              profiles={profiles}
              manualLinkParentStudent={manualLinkParentStudent}
              removeParentStudentLink={removeParentStudentLink}
            />
          )}
          
          {activeSection !== 'parents' && activeSection !== 'users' && (
            <div className="text-center py-16">
              <p style={{ color: 'var(--ack-muted)' }}>
                {activeSection.charAt(0).toUpperCase() + activeSection.slice(1)} management coming soon...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// User Accounts Section
function UserAccountsSection(props: any) {
  const { 
    users, 
    loading, 
    searchTerm, 
    setSearchTerm, 
    roleFilter, 
    setRoleFilter,
    statusFilter,
    setStatusFilter,
    onChangeRole,
    onToggleStatus,
    onReload
  } = props;

  const [showActionModal, setShowActionModal] = React.useState(false);
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  const [newRole, setNewRole] = React.useState('');
  const [actionLoading, setActionLoading] = React.useState(false);

  const handleChangeRole = async () => {
    if (!selectedUser || !newRole) return;

    setActionLoading(true);
    try {
      await onChangeRole(selectedUser.user_id, newRole);
      alert(`Role changed to ${newRole} successfully!`);
      setShowActionModal(false);
      setSelectedUser(null);
      setNewRole('');
      onReload();
    } catch (error) {
      alert(error.message || 'Failed to change role');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (user: User, disable: boolean) => {
    const action = disable ? 'disable' : 'enable';
    if (!confirm(`Are you sure you want to ${action} ${user.full_name}'s account?`)) {
      return;
    }

    try {
      await onToggleStatus(user.user_id, disable);
      alert(`Account ${action}d successfully!`);
      onReload();
    } catch (error) {
      alert(error.message || `Failed to ${action} account`);
    }
  };

  const roleOptions = [
    { value: 'captain', label: 'Captain' },
    { value: 'parent', label: 'Parent' },
    { value: 'student', label: 'Student' },
    { value: 'committee', label: 'Committee Member' }
  ];

  return (
    <div>
      <h2 className="text-lg sm:text-xl font-semibold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        User Accounts
      </h2>

      {/* Filters Bar */}
      <div className="space-y-4 mb-6">
        {/* Search Bar */}
        <div 
          className="rounded-xl p-1"
          style={{
            background: 'var(--ack-surface-2)',
            border: '1px solid var(--ack-border)'
          }}
        >
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full pl-12 pr-4 py-3 rounded-lg bg-transparent text-sm outline-none"
              style={{ color: 'var(--ack-text)' }}
            />
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Role Filter */}
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
              Role
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: 'var(--ack-surface-2)',
                border: '1px solid var(--ack-border)',
                color: 'var(--ack-text)'
              }}
            >
              <option value="">All Roles</option>
              <option value="captain">Captain</option>
              <option value="parent">Parent</option>
              <option value="student">Student</option>
              <option value="committee">Committee</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
              Status
            </label>
            <div 
              className="flex gap-2 p-1 rounded-xl"
              style={{
                background: 'var(--ack-surface-2)',
                border: '1px solid var(--ack-border)'
              }}
            >
              {(['all', 'active', 'disabled'] as const).map((status) => {
                const isActive = statusFilter === status;
                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className="flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize"
                    style={{
                      background: isActive ? 'var(--ack-card)' : 'transparent',
                      color: isActive ? 'var(--ack-heading)' : 'var(--ack-muted)',
                      border: isActive ? '1px solid var(--ack-border)' : '1px solid transparent'
                    }}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading users...
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No users found
        </div>
      ) : (
        <div className="space-y-4">
          {users.map((user: User) => {
            const isDisabled = !!user.disabled_at;
            return (
              <div
                key={user.user_id}
                className="rounded-xl p-4 sm:p-6"
                style={{
                  background: 'var(--ack-surface-2)',
                  border: '1px solid var(--ack-border)',
                  opacity: isDisabled ? 0.7 : 1
                }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  {/* User Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-3 mb-3">
                      {/* Avatar */}
                      <div 
                        className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 font-semibold text-lg"
                        style={{ 
                          background: 'linear-gradient(135deg, #1F5EFF 0%, #6B8CFF 100%)',
                          color: 'white'
                        }}
                      >
                        {user.full_name ? user.full_name.charAt(0).toUpperCase() : '?'}
                      </div>
                      
                      {/* Name & Email */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base mb-1" style={{ color: 'var(--ack-heading)' }}>
                          {user.full_name || 'Unknown User'}
                        </h3>
                        <p className="text-sm break-all" style={{ color: 'var(--ack-muted)' }}>
                          {user.email}
                        </p>
                      </div>
                    </div>

                    {/* Meta Info */}
                    <div className="flex flex-wrap gap-2">
                      {/* Role Badge */}
                      <div 
                        className="px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                        style={{ 
                          background: 'var(--ack-card)',
                          color: 'var(--ack-primary, #1F5EFF)',
                          border: '1px solid var(--ack-border)'
                        }}
                      >
                        {user.role || 'No Role'}
                      </div>

                      {/* Status Badge */}
                      {isDisabled ? (
                        <div 
                          className="px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                          style={{ background: '#FEE2E2', color: '#DC2626' }}
                        >
                          Disabled
                        </div>
                      ) : (
                        <div 
                          className="px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                          style={{ background: '#D1FAE5', color: '#059669' }}
                        >
                          Active
                        </div>
                      )}

                      {/* Last Sign In */}
                      {user.last_sign_in_at && (
                        <div 
                          className="px-3 py-1 rounded-lg text-xs"
                          style={{ 
                            background: 'var(--ack-card)',
                            color: 'var(--ack-muted)',
                            border: '1px solid var(--ack-border)'
                          }}
                        >
                          Last active: {new Date(user.last_sign_in_at).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col sm:flex-row gap-2 sm:flex-shrink-0">
                    <button
                      onClick={() => {
                        setSelectedUser(user);
                        setNewRole(user.role || '');
                        setShowActionModal(true);
                      }}
                      className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                      style={{
                        background: 'var(--ack-card)',
                        color: 'var(--ack-text)',
                        border: '1px solid var(--ack-border)'
                      }}
                    >
                      Change Role
                    </button>
                    
                    <button
                      onClick={() => handleToggleStatus(user, !isDisabled)}
                      className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
                      style={{
                        background: isDisabled ? '#D1FAE5' : '#FEE2E2',
                        color: isDisabled ? '#059669' : '#DC2626'
                      }}
                    >
                      {isDisabled ? 'Enable' : 'Disable'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Change Role Modal */}
      {showActionModal && selectedUser && (
        <div 
          className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-6 z-50"
          style={{ 
            background: 'rgba(0, 0, 0, 0.3)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            animation: 'fadeIn 0.2s ease-out'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowActionModal(false);
              setSelectedUser(null);
              setNewRole('');
            }
          }}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl"
            style={{
              background: 'var(--ack-card)',
              backdropFilter: 'blur(26px) saturate(1.7)',
              WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
              border: '1px solid var(--ack-glass-border)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              animation: 'slideUpModal 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              Change User Role
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--ack-muted)' }}>
              Change role for <strong style={{ color: 'var(--ack-heading)' }}>{selectedUser.full_name}</strong>
            </p>

            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--ack-muted)' }}>
                Select New Role
              </label>
              <div className="grid grid-cols-2 gap-3">
                {roleOptions.map((opt) => {
                  const isSelected = newRole === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setNewRole(opt.value)}
                      className="px-4 py-3.5 rounded-xl text-sm font-semibold transition-all text-center"
                      style={{
                        background: isSelected ? 'var(--ack-primary, #1F5EFF)' : 'var(--ack-surface-2)',
                        color: isSelected ? 'white' : 'var(--ack-text)',
                        border: `1px solid ${isSelected ? 'var(--ack-primary, #1F5EFF)' : 'var(--ack-border)'}`,
                        transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                        boxShadow: isSelected ? '0 4px 12px rgba(31, 94, 255, 0.3)' : 'none'
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowActionModal(false);
                  setSelectedUser(null);
                  setNewRole('');
                }}
                disabled={actionLoading}
                className="flex-1 px-6 py-3 rounded-xl text-sm font-semibold transition-all"
                style={{
                  background: 'var(--ack-surface-2)',
                  color: 'var(--ack-text)',
                  border: '1px solid var(--ack-border)',
                  opacity: actionLoading ? 0.5 : 1,
                  cursor: actionLoading ? 'not-allowed' : 'pointer'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleChangeRole}
                disabled={!newRole || newRole === selectedUser.role || actionLoading}
                className="flex-1 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all"
                style={{
                  background: (newRole && newRole !== selectedUser.role && !actionLoading) ? 'var(--ack-primary, #1F5EFF)' : 'rgba(107, 114, 128, 0.3)',
                  cursor: (newRole && newRole !== selectedUser.role && !actionLoading) ? 'pointer' : 'not-allowed',
                  opacity: (newRole && newRole !== selectedUser.role && !actionLoading) ? 1 : 0.6,
                  boxShadow: (newRole && newRole !== selectedUser.role && !actionLoading) ? '0 4px 12px rgba(31, 94, 255, 0.3)' : 'none'
                }}
              >
                {actionLoading ? 'Changing...' : 'Change Role'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Parent Management Section
function ParentManagementSection(props: any) {
  const { users, loading, searchTerm, setSearchTerm, parentLinks, students, profiles, manualLinkParentStudent, removeParentStudentLink } = props;

  const [showLinkModal, setShowLinkModal] = React.useState(false);
  const [linkingParent, setLinkingParent] = React.useState<User | null>(null);
  const [selectedStudentId, setSelectedStudentId] = React.useState('');
  const [studentSearchTerm, setStudentSearchTerm] = React.useState('');

  const getLinkedStudents = (parentId: string) => {
    return parentLinks
      .filter((link: any) => link.parent_id === parentId)
      .map((link: any) => students.find((s: any) => s.id === link.student_id))
      .filter(Boolean);
  };

  const getFilteredStudents = () => {
    if (!linkingParent) return [];
    
    return students
      .filter((s: any) => !s.left_at)
      .filter((student: any) => {
        const profile = profiles.find((p: any) => p.id === student.id);
        const name = (profile?.name || student.full_name || '').toLowerCase();
        return name.includes(studentSearchTerm.toLowerCase());
      })
      .map((student: any) => {
        const profile = profiles.find((p: any) => p.id === student.id);
        const alreadyLinked = parentLinks.some(
          (link: any) => link.parent_id === linkingParent.user_id && link.student_id === student.id
        );
        return {
          ...student,
          displayName: profile?.name || student.full_name || 'Unknown Student',
          alreadyLinked,
        };
      })
      .sort((a: any, b: any) => {
        if (a.alreadyLinked && !b.alreadyLinked) return 1;
        if (!a.alreadyLinked && b.alreadyLinked) return -1;
        return a.displayName.localeCompare(b.displayName);
      });
  };

  const handleLinkStudent = async () => {
    if (!linkingParent || !selectedStudentId) {
      alert('Please select a student');
      return;
    }

    try {
      const success = await manualLinkParentStudent(linkingParent.user_id, selectedStudentId);
      if (success) {
        alert('Parent and student linked successfully!');
        setShowLinkModal(false);
        setLinkingParent(null);
        setSelectedStudentId('');
        setStudentSearchTerm('');
        window.location.reload();
      } else {
        alert('Failed to link parent and student. They might already be linked.');
      }
    } catch (error) {
      alert(error.message || 'Failed to link parent and student');
    }
  };

  return (
    <div>
      <h2 className="text-lg sm:text-xl font-semibold mb-4" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
        Parent Management
      </h2>

      {/* Search Bar */}
      <div 
        className="rounded-xl p-1 mb-6"
        style={{
          background: 'var(--ack-surface-2)',
          border: '1px solid var(--ack-border)'
        }}
      >
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search parents by name or email..."
            className="w-full pl-12 pr-4 py-3 rounded-lg bg-transparent text-sm outline-none"
            style={{ color: 'var(--ack-text)' }}
          />
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          Loading parents...
        </div>
      ) : users.length === 0 ? (
        <div className="text-center py-16" style={{ color: 'var(--ack-muted)' }}>
          No parents found
        </div>
      ) : (
        <div className="space-y-4">
          {users.map((parent: User) => {
            const linkedStudents = getLinkedStudents(parent.user_id);
            return (
              <div
                key={parent.user_id}
                className="rounded-xl p-4 sm:p-6"
                style={{
                  background: 'var(--ack-surface-2)',
                  border: '1px solid var(--ack-border)'
                }}
              >
                <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold mb-1 text-base" style={{ color: 'var(--ack-heading)' }}>
                      {parent.full_name}
                    </h3>
                    <p className="text-sm break-all" style={{ color: 'var(--ack-muted)' }}>
                      {parent.email}
                    </p>
                  </div>
                  {parent.disabled_at && (
                    <span 
                      className="px-3 py-1 rounded-lg text-xs font-semibold uppercase tracking-wide"
                      style={{ background: '#FEE2E2', color: '#DC2626' }}
                    >
                      Disabled
                    </span>
                  )}
                </div>

                <div 
                  className="pt-4 mt-4"
                  style={{ borderTop: '1px solid var(--ack-border)' }}
                >
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-3">
                    <div className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--ack-muted)' }}>
                      Linked Students ({linkedStudents.length})
                    </div>
                    <button
                      onClick={() => {
                        setLinkingParent(parent);
                        setShowLinkModal(true);
                      }}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white transition-all"
                      style={{ background: 'var(--ack-primary, #1F5EFF)' }}
                    >
                      <Link size={16} />
                      Link Student
                    </button>
                  </div>

                  {linkedStudents.length === 0 ? (
                    <p className="text-sm italic py-3" style={{ color: 'var(--ack-muted)' }}>
                      No students linked yet
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {linkedStudents.map((student: any) => (
                        <div
                          key={student.id}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium"
                          style={{ 
                            background: 'var(--ack-card)',
                            border: '1px solid var(--ack-border)',
                            color: 'var(--ack-text)'
                          }}
                        >
                          <span>{student.full_name}</span>
                          <button
                            onClick={async () => {
                              if (confirm(`Remove link between ${parent.full_name} and ${student.full_name}?`)) {
                                try {
                                  await removeParentStudentLink(parent.user_id, student.id);
                                  alert('Link removed successfully');
                                  window.location.reload();
                                } catch (error) {
                                  alert(error.message || 'Failed to remove link');
                                }
                              }
                            }}
                            className="p-0.5 hover:opacity-70 transition-opacity"
                            style={{ color: '#DC2626' }}
                          >
                            <XCircle size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Link Modal */}
      {showLinkModal && linkingParent && (
        <div 
          className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-6 z-50"
          style={{ 
            background: 'rgba(0, 0, 0, 0.3)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            animation: 'fadeIn 0.2s ease-out'
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowLinkModal(false);
              setLinkingParent(null);
              setSelectedStudentId('');
              setStudentSearchTerm('');
            }
          }}
        >
          <div
            className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-6 shadow-2xl max-h-[85vh] flex flex-col"
            style={{
              background: 'var(--ack-card)',
              backdropFilter: 'blur(26px) saturate(1.7)',
              WebkitBackdropFilter: 'blur(26px) saturate(1.7)',
              border: '1px solid var(--ack-glass-border)',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
              animation: 'slideUpModal 0.3s cubic-bezier(0.22, 1, 0.36, 1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold mb-2" style={{ color: 'var(--ack-heading)', fontFamily: 'Poppins, sans-serif' }}>
              Link Student to Parent
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--ack-muted)' }}>
              Select a student to link with <strong style={{ color: 'var(--ack-heading)' }}>{linkingParent.full_name}</strong>
            </p>

            {/* Search Students */}
            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: 'var(--ack-muted)' }}>
                Search Students
              </label>
              <div 
                className="rounded-xl p-1"
                style={{
                  background: 'var(--ack-surface-2)',
                  border: '1px solid var(--ack-border)'
                }}
              >
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--ack-muted)' }} />
                  <input
                    type="text"
                    value={studentSearchTerm}
                    onChange={(e) => setStudentSearchTerm(e.target.value)}
                    placeholder="Type to search students..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-transparent text-sm outline-none"
                    style={{ color: 'var(--ack-text)' }}
                  />
                </div>
              </div>
            </div>

            {/* Select Student */}
            <div className="mb-6 flex-1 overflow-hidden flex flex-col">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: 'var(--ack-muted)' }}>
                Select Student
              </label>
              {getFilteredStudents().length === 0 ? (
                <div className="text-center py-8 rounded-xl" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)' }}>
                  <p className="text-sm" style={{ color: 'var(--ack-muted)' }}>
                    {studentSearchTerm ? `No students found matching "${studentSearchTerm}"` : 'No students available'}
                  </p>
                </div>
              ) : (
                <div className="overflow-y-auto rounded-xl p-2" style={{ background: 'var(--ack-surface-2)', border: '1px solid var(--ack-border)', maxHeight: '300px' }}>
                  <div className="space-y-2">
                    {getFilteredStudents().map((student: any) => {
                      const isSelected = selectedStudentId === student.id;
                      const isDisabled = student.alreadyLinked;
                      return (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => !isDisabled && setSelectedStudentId(student.id)}
                          disabled={isDisabled}
                          className="w-full px-4 py-3 rounded-xl text-sm font-medium transition-all text-left flex items-center justify-between"
                          style={{
                            background: isSelected ? 'var(--ack-primary, #1F5EFF)' : isDisabled ? 'transparent' : 'var(--ack-card)',
                            color: isSelected ? 'white' : isDisabled ? 'var(--ack-muted)' : 'var(--ack-text)',
                            border: `1px solid ${isSelected ? 'var(--ack-primary, #1F5EFF)' : 'var(--ack-border)'}`,
                            opacity: isDisabled ? 0.5 : 1,
                            cursor: isDisabled ? 'not-allowed' : 'pointer',
                            transform: isSelected ? 'scale(1.02)' : 'scale(1)',
                            boxShadow: isSelected ? '0 4px 12px rgba(31, 94, 255, 0.3)' : 'none'
                          }}
                        >
                          <span>{student.displayName}</span>
                          {isDisabled && (
                            <span className="text-xs px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.1)' }}>
                              Already Linked
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowLinkModal(false);
                  setLinkingParent(null);
                  setSelectedStudentId('');
                  setStudentSearchTerm('');
                }}
                className="flex-1 px-6 py-3 rounded-xl text-sm font-semibold transition-all"
                style={{
                  background: 'var(--ack-surface-2)',
                  color: 'var(--ack-text)',
                  border: '1px solid var(--ack-border)'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLinkStudent}
                disabled={!selectedStudentId}
                className="flex-1 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all"
                style={{
                  background: selectedStudentId ? 'var(--ack-primary, #1F5EFF)' : 'rgba(107, 114, 128, 0.3)',
                  cursor: selectedStudentId ? 'pointer' : 'not-allowed',
                  opacity: selectedStudentId ? 1 : 0.6,
                  boxShadow: selectedStudentId ? '0 4px 12px rgba(31, 94, 255, 0.3)' : 'none'
                }}
              >
                Link Student
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
