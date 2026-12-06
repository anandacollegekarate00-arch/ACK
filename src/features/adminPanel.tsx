import React from 'react';
import { ChevronLeft, Users, Shield, Activity, Link, Search, Filter, ChevronDown, CheckCircle, XCircle, AlertCircle } from '../icons';

interface User {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  disabled_at: string | null;
  created_at: string;
  last_sign_in_at: string | null;
}

interface ActivityLog {
  id: string;
  performed_by_id: string;
  performed_by_name: string;
  action_type: string;
  target_user_id: string | null;
  target_user_name: string | null;
  performed_at: string;
  description: string;
  metadata: any;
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
  getActivityHistory: (filters?: any) => Promise<ActivityLog[]>;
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
    getAllUsers,
    promoteToAdmin,
    revokeAdmin,
    toggleAccountStatus,
    changeUserRole,
    getActivityHistory,
    generateLinkingCode,
    revokeLinkingCode,
    manualLinkParentStudent,
    removeParentStudentLink,
    getActiveLinkingCodes,
  } = props;

  const [activeSection, setActiveSection] = React.useState<Section>('users');
  const [users, setUsers] = React.useState<User[]>([]);
  const [activityLogs, setActivityLogs] = React.useState<ActivityLog[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [roleFilter, setRoleFilter] = React.useState<string>('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'disabled'>('all');
  const [actionFilter, setActionFilter] = React.useState<string>('');

  // Check if current user is admin or super_admin
  const currentProfile = profiles.find((p) => p.id === currentUser?.id);
  const isAdmin = currentProfile?.role === 'admin' || currentProfile?.role === 'super_admin';
  const isSuperAdmin = currentProfile?.role === 'super_admin';

  // Load data when section changes
  React.useEffect(() => {
    if (activeSection === 'users' || activeSection === 'parents' || activeSection === 'admins') {
      loadUsers();
    } else if (activeSection === 'activity') {
      loadActivity();
    }
  }, [activeSection, roleFilter, statusFilter, searchTerm]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const filters: any = { search: searchTerm || undefined };
      
      if (activeSection === 'users') {
        // Show all non-admin users
        if (roleFilter && roleFilter !== 'all') {
          filters.role = roleFilter;
        }
      } else if (activeSection === 'parents') {
        filters.role = 'parent';
      } else if (activeSection === 'admins') {
        // Show only admin and super_admin
        // We'll filter client-side since RPC doesn't support multi-role filter
      }

      if (statusFilter !== 'all') {
        filters.disabled = statusFilter === 'disabled';
      }

      const data = await getAllUsers(filters);
      
      // Filter admins client-side
      if (activeSection === 'admins') {
        setUsers(data.filter((u) => u.role === 'admin' || u.role === 'super_admin'));
      } else {
        setUsers(data);
      }
    } catch (error) {
      console.error('Failed to load users:', error);
      alert(error.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const loadActivity = async () => {
    setLoading(true);
    try {
      const data = await getActivityHistory({
        action: actionFilter || undefined,
      });
      setActivityLogs(data);
    } catch (error) {
      console.error('Failed to load activity:', error);
      alert(error.message || 'Failed to load activity history');
    } finally {
      setLoading(false);
    }
  };

  const handlePromoteUser = async (userId: string, role: 'admin' | 'super_admin') => {
    if (!isSuperAdmin) {
      alert('Only super admins can promote users');
      return;
    }
    if (!confirm(`Promote this user to ${role}?`)) return;
    
    try {
      setLoading(true);
      const result = await promoteToAdmin(userId, role);
      if (result.success) {
        alert(result.message);
        await loadUsers();
      } else {
        alert(result.error || 'Failed to promote user');
      }
    } catch (error) {
      alert(error.message || 'Failed to promote user');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoteAdmin = async (userId: string) => {
    if (!isSuperAdmin) {
      alert('Only super admins can demote admins');
      return;
    }
    if (userId === currentUser?.id) {
      alert('You cannot demote yourself');
      return;
    }
    if (!confirm('Demote this admin? They will become a parent user.')) return;

    try {
      setLoading(true);
      const result = await revokeAdmin(userId, 'parent');
      if (result.success) {
        alert(result.message);
        await loadUsers();
      } else {
        alert(result.error || 'Failed to demote admin');
      }
    } catch (error) {
      alert(error.message || 'Failed to demote admin');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (userId: string, disable: boolean) => {
    if (userId === currentUser?.id) {
      alert('You cannot disable your own account');
      return;
    }
    const action = disable ? 'disable' : 'enable';
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} this account?`)) return;

    try {
      setLoading(true);
      const result = await toggleAccountStatus(userId, disable);
      if (result.success) {
        alert(result.message);
        await loadUsers();
      } else {
        alert(result.error || `Failed to ${action} account`);
      }
    } catch (error) {
      alert(error.message || `Failed to ${action} account`);
    } finally {
      setLoading(false);
    }
  };

  const handleChangeRole = async (userId: string, newRole: string) => {
    if (!confirm(`Change this user's role to ${newRole}?`)) return;

    try {
      setLoading(true);
      const result = await changeUserRole(userId, newRole);
      if (result.success) {
        alert(result.message);
        await loadUsers();
      } else {
        alert(result.error || 'Failed to change role');
      }
    } catch (error) {
      alert(error.message || 'Failed to change role');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <AlertCircle size={48} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Access Denied</h2>
        <p style={{ color: '#64748b', marginBottom: 24 }}>You don't have permission to access the admin panel.</p>
        <button onClick={onClose} style={{ padding: '8px 16px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer' }}>
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: '#f8fafc' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid #e2e8f0', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 16 }}>
        <button onClick={onClose} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b', fontSize: 14 }}>
          <ChevronLeft size={20} />
          Back
        </button>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Admin Panel</h1>
          <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>Manage users, permissions, and system activity</p>
        </div>
        {isSuperAdmin && (
          <div style={{ padding: '4px 12px', background: '#fbbf24', color: 'white', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
            SUPER ADMIN
          </div>
        )}
        {isAdmin && !isSuperAdmin && (
          <div style={{ padding: '4px 12px', background: '#3b82f6', color: 'white', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
            ADMIN
          </div>
        )}
      </div>

      {/* Section Navigation */}
      <div style={{ background: 'white', borderBottom: '1px solid #e2e8f0', padding: '0 24px', display: 'flex', gap: 24 }}>
        <button
          onClick={() => setActiveSection('users')}
          style={{
            padding: '16px 0',
            background: 'transparent',
            border: 'none',
            borderBottom: activeSection === 'users' ? '2px solid #3b82f6' : '2px solid transparent',
            color: activeSection === 'users' ? '#3b82f6' : '#64748b',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Users size={18} />
          User Accounts
        </button>
        <button
          onClick={() => setActiveSection('parents')}
          style={{
            padding: '16px 0',
            background: 'transparent',
            border: 'none',
            borderBottom: activeSection === 'parents' ? '2px solid #3b82f6' : '2px solid transparent',
            color: activeSection === 'parents' ? '#3b82f6' : '#64748b',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Link size={18} />
          Parent Management
        </button>
        {isSuperAdmin && (
          <button
            onClick={() => setActiveSection('admins')}
            style={{
              padding: '16px 0',
              background: 'transparent',
              border: 'none',
              borderBottom: activeSection === 'admins' ? '2px solid #3b82f6' : '2px solid transparent',
              color: activeSection === 'admins' ? '#3b82f6' : '#64748b',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Shield size={18} />
            Admin Management
          </button>
        )}
        <button
          onClick={() => setActiveSection('activity')}
          style={{
            padding: '16px 0',
            background: 'transparent',
            border: 'none',
            borderBottom: activeSection === 'activity' ? '2px solid #3b82f6' : '2px solid transparent',
            color: activeSection === 'activity' ? '#3b82f6' : '#64748b',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Activity size={18} />
          Activity History
        </button>
      </div>

      {/* Content Area */}
      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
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
            onToggleStatus={handleToggleStatus}
            onChangeRole={handleChangeRole}
            onPromoteToAdmin={handlePromoteUser}
            isSuperAdmin={isSuperAdmin}
          />
        )}
        
        {activeSection === 'parents' && (
          <ParentManagementSection
            users={users.filter((u) => u.role === 'parent')}
            loading={loading}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            parentLinks={parentLinks}
            students={students}
            profiles={profiles}
            generateLinkingCode={generateLinkingCode}
            manualLinkParentStudent={manualLinkParentStudent}
            removeParentStudentLink={removeParentStudentLink}
            getActiveLinkingCodes={getActiveLinkingCodes}
          />
        )}
        
        {activeSection === 'admins' && isSuperAdmin && (
          <AdminManagementSection
            users={users}
            loading={loading}
            currentUserId={currentUser?.id}
            onPromoteToAdmin={handlePromoteUser}
            onDemoteAdmin={handleDemoteAdmin}
            onToggleStatus={handleToggleStatus}
          />
        )}
        
        {activeSection === 'activity' && (
          <ActivityHistorySection
            logs={activityLogs}
            loading={loading}
            actionFilter={actionFilter}
            setActionFilter={setActionFilter}
          />
        )}
      </div>
    </div>
  );
}

// ============================================
// USER ACCOUNTS SECTION
// ============================================

function UserAccountsSection(props) {
  const { users, loading, searchTerm, setSearchTerm, roleFilter, setRoleFilter, statusFilter, setStatusFilter, onToggleStatus, onChangeRole, onPromoteToAdmin, isSuperAdmin } = props;

  return (
    <div>
      {/* Filters */}
      <div style={{ background: 'white', borderRadius: 8, padding: 16, marginBottom: 16, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 300px' }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>Search</label>
          <div style={{ position: 'relative' }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              style={{ width: '100%', padding: '10px 10px 10px 40px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 14 }}
            />
          </div>
        </div>
        <div style={{ flex: '0 1 200px' }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>Role</label>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} style={{ width: '100%', padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 14 }}>
            <option value="">All Roles</option>
            <option value="coach">Coach</option>
            <option value="captain">Captain</option>
            <option value="senior_player">Senior Player</option>
            <option value="parent">Parent</option>
          </select>
        </div>
        <div style={{ flex: '0 1 200px' }}>
          <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} style={{ width: '100%', padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 14 }}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>Loading users...</div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>No users found</div>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                <th style={{ padding: 16, textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>User</th>
                <th style={{ padding: 16, textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Role</th>
                <th style={{ padding: 16, textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: 16, textAlign: 'left', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Last Sign In</th>
                <th style={{ padding: 16, textAlign: 'right', fontSize: 12, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.user_id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: 16 }}>
                    <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{user.full_name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{user.email}</div>
                  </td>
                  <td style={{ padding: 16 }}>
                    <span style={{ padding: '4px 8px', background: getRoleBadgeColor(user.role), color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                      {user.role.replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: 16 }}>
                    {user.disabled_at ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#ef4444', fontSize: 14 }}>
                        <XCircle size={16} />
                        Disabled
                      </span>
                    ) : (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#10b981', fontSize: 14 }}>
                        <CheckCircle size={16} />
                        Active
                      </span>
                    )}
                  </td>
                  <td style={{ padding: 16, fontSize: 14, color: '#64748b' }}>
                    {user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString() : 'Never'}
                  </td>
                  <td style={{ padding: 16, textAlign: 'right' }}>
                    <UserActionsMenu
                      user={user}
                      onToggleStatus={onToggleStatus}
                      onChangeRole={onChangeRole}
                      onPromoteToAdmin={onPromoteToAdmin}
                      isSuperAdmin={isSuperAdmin}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function UserActionsMenu({ user, onToggleStatus, onChangeRole, onPromoteToAdmin, isSuperAdmin }) {
  const [open, setOpen] = React.useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ padding: '6px 12px', background: '#f1f5f9', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 500 }}
      >
        Actions
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
          <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 20, minWidth: 200 }}>
            {user.disabled_at ? (
              <button onClick={() => { onToggleStatus(user.user_id, false); setOpen(false); }} style={{ width: '100%', padding: '12px 16px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                Enable Account
              </button>
            ) : (
              <button onClick={() => { onToggleStatus(user.user_id, true); setOpen(false); }} style={{ width: '100%', padding: '12px 16px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                Disable Account
              </button>
            )}
            {isSuperAdmin && user.role !== 'admin' && user.role !== 'super_admin' && (
              <button onClick={() => { onPromoteToAdmin(user.user_id, 'admin'); setOpen(false); }} style={{ width: '100%', padding: '12px 16px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, borderTop: '1px solid #e2e8f0' }}>
                Promote to Admin
              </button>
            )}
            {user.role !== 'admin' && user.role !== 'super_admin' && (
              <>
                <div style={{ borderTop: '1px solid #e2e8f0', padding: '8px 16px', fontSize: 12, fontWeight: 600, color: '#64748b' }}>Change Role</div>
                {['coach', 'captain', 'senior_player', 'parent'].filter((r) => r !== user.role).map((role) => (
                  <button key={role} onClick={() => { onChangeRole(user.user_id, role); setOpen(false); }} style={{ width: '100%', padding: '8px 24px', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>
                    {role.replace('_', ' ').charAt(0).toUpperCase() + role.replace('_', ' ').slice(1)}
                  </button>
                ))}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================
// PARENT MANAGEMENT SECTION
// ============================================

function ParentManagementSection(props) {
  const { users, loading, searchTerm, setSearchTerm, parentLinks, students, profiles, generateLinkingCode, manualLinkParentStudent, removeParentStudentLink, getActiveLinkingCodes } = props;

  const [selectedParent, setSelectedParent] = React.useState<User | null>(null);
  const [showLinkModal, setShowLinkModal] = React.useState(false);
  const [linkingParent, setLinkingParent] = React.useState<User | null>(null);
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>('');
  const [studentSearchTerm, setStudentSearchTerm] = React.useState<string>('');

  const getLinkedStudents = (parentId: string) => {
    return parentLinks.filter((link) => link.parent_id === parentId).map((link) => students.find((s) => s.id === link.student_id)).filter(Boolean);
  };

  const getFilteredStudents = () => {
    if (!linkingParent) return [];
    
    return students
      .filter((s) => !s.left_at) // Only active students
      .filter((student) => {
        const profile = profiles.find((p) => p.id === student.id);
        const name = (profile?.name || student.full_name || '').toLowerCase();
        return name.includes(studentSearchTerm.toLowerCase());
      })
      .map((student) => {
        const profile = profiles.find((p) => p.id === student.id);
        const alreadyLinked = parentLinks.some(
          (link) => link.parent_id === linkingParent.user_id && link.student_id === student.id
        );
        return {
          ...student,
          displayName: profile?.name || student.full_name || 'Unknown Student',
          alreadyLinked,
        };
      })
      .sort((a, b) => {
        // Sort already linked students to the bottom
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
        // Trigger a reload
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
      {/* Search */}
      <div style={{ background: 'white', borderRadius: 8, padding: 16, marginBottom: 16 }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search parents by name or email..."
            style={{ width: '100%', padding: '10px 10px 10px 40px', border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 14 }}
          />
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>Loading parents...</div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>No parents found</div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {users.map((parent) => {
            const linkedStudents = getLinkedStudents(parent.user_id);
            return (
              <div key={parent.user_id} style={{ background: 'white', borderRadius: 8, padding: 20, border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>{parent.full_name}</div>
                    <div style={{ fontSize: 14, color: '#64748b' }}>{parent.email}</div>
                  </div>
                  {parent.disabled_at && (
                    <span style={{ padding: '4px 8px', background: '#fecaca', color: '#dc2626', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                      DISABLED
                    </span>
                  )}
                </div>
                
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#64748b' }}>Linked Students ({linkedStudents.length})</div>
                    <button
                      onClick={() => {
                        setLinkingParent(parent);
                        setShowLinkModal(true);
                      }}
                      style={{ 
                        padding: '6px 12px', 
                        background: '#3b82f6', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: 6, 
                        cursor: 'pointer', 
                        fontSize: 13, 
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <Link size={14} />
                      Link Student
                    </button>
                  </div>
                  {linkedStudents.length === 0 ? (
                    <div style={{ fontSize: 14, color: '#94a3b8', fontStyle: 'italic' }}>No students linked</div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {linkedStudents.map((student) => (
                        <div key={student.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', background: '#f1f5f9', borderRadius: 6, fontSize: 14 }}>
                          <span>{student.full_name}</span>
                          <button
                            onClick={async () => {
                              if (confirm(`Remove link between ${parent.full_name} and ${student.full_name}?`)) {
                                try {
                                  await removeParentStudentLink(parent.user_id, student.id);
                                  alert('Link removed successfully');
                                } catch (error) {
                                  alert(error.message || 'Failed to remove link');
                                }
                              }
                            }}
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', padding: 0, display: 'flex' }}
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

      {/* Link Student Modal */}
      {showLinkModal && linkingParent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: 'white',
            borderRadius: 12,
            padding: 24,
            maxWidth: 500,
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto',
          }}>
            <h3 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Link Student to Parent</h3>
            <p style={{ fontSize: 14, color: '#64748b', marginBottom: 20 }}>
              Select a student to link with <strong>{linkingParent.full_name}</strong>
            </p>

            {/* Search Bar */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>
                Search Students
              </label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  type="text"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  placeholder="Type to search students..."
                  style={{
                    width: '100%',
                    padding: '10px 10px 10px 40px',
                    border: '1px solid #e2e8f0',
                    borderRadius: 6,
                    fontSize: 14,
                  }}
                />
              </div>
            </div>

            {/* Student Selection */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>
                Select Student
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  fontSize: 14,
                  maxHeight: 200,
                }}
                size={8}
              >
                <option value="">-- Choose a student --</option>
                {getFilteredStudents().map((student) => (
                  <option 
                    key={student.id} 
                    value={student.id}
                    disabled={student.alreadyLinked}
                  >
                    {student.displayName} 
                    {student.alreadyLinked ? ' (Already Linked)' : ''}
                  </option>
                ))}
              </select>
              {getFilteredStudents().length === 0 && studentSearchTerm && (
                <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 8, fontStyle: 'italic' }}>
                  No students found matching "{studentSearchTerm}"
                </p>
              )}
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowLinkModal(false);
                  setLinkingParent(null);
                  setSelectedStudentId('');
                  setStudentSearchTerm('');
                }}
                style={{
                  padding: '10px 20px',
                  background: '#f1f5f9',
                  color: '#64748b',
                  border: 'none',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLinkStudent}
                disabled={!selectedStudentId}
                style={{
                  padding: '10px 20px',
                  background: selectedStudentId ? '#3b82f6' : '#cbd5e1',
                  color: 'white',
                  border: 'none',
                  borderRadius: 6,
                  cursor: selectedStudentId ? 'pointer' : 'not-allowed',
                  fontSize: 14,
                  fontWeight: 500,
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

// ============================================
// ADMIN MANAGEMENT SECTION
// ============================================

function AdminManagementSection(props) {
  const { users, loading, currentUserId, onPromoteToAdmin, onDemoteAdmin, onToggleStatus } = props;

  return (
    <div>
      <div style={{ background: 'white', borderRadius: 8, padding: 24, marginBottom: 24 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>⚠️ Admin Management</h3>
        <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>
          Only super admins can manage admin accounts. Be careful when demoting admins or disabling accounts.
        </p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>Loading admins...</div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>No admin accounts found</div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {users.map((admin) => {
            const isCurrentUser = admin.user_id === currentUserId;
            const isSuperAdmin = admin.role === 'super_admin';
            
            return (
              <div key={admin.user_id} style={{ background: 'white', borderRadius: 8, padding: 20, border: '2px solid ' + (isSuperAdmin ? '#fbbf24' : '#3b82f6') }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                      {admin.full_name}
                      {isCurrentUser && <span style={{ fontSize: 12, color: '#3b82f6' }}>(You)</span>}
                    </div>
                    <div style={{ fontSize: 14, color: '#64748b' }}>{admin.email}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {isSuperAdmin && (
                      <span style={{ padding: '4px 12px', background: '#fbbf24', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        SUPER ADMIN
                      </span>
                    )}
                    {!isSuperAdmin && (
                      <span style={{ padding: '4px 12px', background: '#3b82f6', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        ADMIN
                      </span>
                    )}
                    {admin.disabled_at && (
                      <span style={{ padding: '4px 12px', background: '#ef4444', color: 'white', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>
                        DISABLED
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #e2e8f0', display: 'flex', gap: 12 }}>
                  {!isCurrentUser && (
                    <>
                      <button
                        onClick={() => onDemoteAdmin(admin.user_id)}
                        style={{ padding: '8px 16px', background: '#ef4444', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 500 }}
                      >
                        Demote to Parent
                      </button>
                      {admin.disabled_at ? (
                        <button
                          onClick={() => onToggleStatus(admin.user_id, false)}
                          style={{ padding: '8px 16px', background: '#10b981', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 500 }}
                        >
                          Enable Account
                        </button>
                      ) : (
                        <button
                          onClick={() => onToggleStatus(admin.user_id, true)}
                          style={{ padding: '8px 16px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14, fontWeight: 500 }}
                        >
                          Disable Account
                        </button>
                      )}
                    </>
                  )}
                  {isCurrentUser && (
                    <div style={{ fontSize: 14, color: '#94a3b8', fontStyle: 'italic' }}>
                      You cannot modify your own admin account
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================
// ACTIVITY HISTORY SECTION
// ============================================

function ActivityHistorySection(props) {
  const { logs, loading, actionFilter, setActionFilter } = props;

  return (
    <div>
      {/* Filter */}
      <div style={{ background: 'white', borderRadius: 8, padding: 16, marginBottom: 16 }}>
        <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 8 }}>Filter by Action</label>
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} style={{ width: '100%', maxWidth: 300, padding: 10, border: '1px solid #e2e8f0', borderRadius: 6, fontSize: 14 }}>
          <option value="">All Actions</option>
          <option value="user_created">User Created</option>
          <option value="user_disabled">User Disabled</option>
          <option value="user_enabled">User Enabled</option>
          <option value="role_changed">Role Changed</option>
          <option value="admin_promoted">Admin Promoted</option>
          <option value="admin_demoted">Admin Demoted</option>
          <option value="parent_linked">Parent Linked</option>
          <option value="parent_unlinked">Parent Unlinked</option>
          <option value="linking_code_generated">Linking Code Generated</option>
          <option value="linking_code_revoked">Linking Code Revoked</option>
        </select>
      </div>

      {/* Logs */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>Loading activity...</div>
      ) : logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 48, color: '#64748b' }}>No activity found</div>
      ) : (
        <div style={{ background: 'white', borderRadius: 8, overflow: 'hidden' }}>
          {logs.map((log, index) => (
            <div key={log.id} style={{ padding: 16, borderBottom: index < logs.length - 1 ? '1px solid #e2e8f0' : 'none' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{log.description || formatActionType(log.action_type)}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>
                    By: {log.performed_by_name || 'Unknown'} 
                    {log.target_user_name && ` → ${log.target_user_name}`}
                  </div>
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap', marginLeft: 16 }}>
                  {new Date(log.performed_at).toLocaleString()}
                </div>
              </div>
              <span style={{ display: 'inline-block', padding: '2px 8px', background: getActionBadgeColor(log.action_type), color: 'white', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                {log.action_type.replace(/_/g, ' ').toUpperCase()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================
// HELPER FUNCTIONS
// ============================================

function getRoleBadgeColor(role: string): string {
  switch (role) {
    case 'super_admin': return '#fbbf24';
    case 'admin': return '#3b82f6';
    case 'coach': return '#8b5cf6';
    case 'captain': return '#06b6d4';
    case 'senior_player': return '#10b981';
    case 'parent': return '#64748b';
    default: return '#94a3b8';
  }
}

function getActionBadgeColor(action: string): string {
  if (action.includes('created') || action.includes('linked') || action.includes('promoted') || action.includes('enabled')) {
    return '#10b981';
  }
  if (action.includes('disabled') || action.includes('revoked') || action.includes('demoted') || action.includes('unlinked')) {
    return '#ef4444';
  }
  if (action.includes('changed') || action.includes('modified')) {
    return '#f59e0b';
  }
  return '#64748b';
}

function formatActionType(action: string): string {
  return action
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
