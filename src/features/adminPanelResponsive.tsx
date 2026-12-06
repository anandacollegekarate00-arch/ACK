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

export function AdminPanelViewPremium(props: AdminPanelProps) {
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
  const [mounted, setMounted] = React.useState(false);
  const [isMobile, setIsMobile] = React.useState(false);

  const currentProfile = profiles.find((p) => p.id === currentUser?.id);
  const isAdmin = currentProfile?.role === 'admin' || currentProfile?.role === 'super_admin';
  const isSuperAdmin = currentProfile?.role === 'super_admin';

  React.useEffect(() => {
    setMounted(true);
    
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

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
        if (roleFilter && roleFilter !== 'all') {
          filters.role = roleFilter;
        }
      } else if (activeSection === 'parents') {
        filters.role = 'parent';
      }

      if (statusFilter !== 'all') {
        filters.disabled = statusFilter === 'disabled';
      }

      const data = await getAllUsers(filters);
      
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
      <div style={{
        position: 'fixed',
        inset: 0,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isMobile ? 16 : 24,
        zIndex: 9999
      }}>
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(20px)',
          borderRadius: isMobile ? 16 : 24,
          padding: isMobile ? 32 : 48,
          maxWidth: 420,
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
          transform: mounted ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(20px)',
          opacity: mounted ? 1 : 0,
          transition: 'all 600ms cubic-bezier(0.23, 1, 0.32, 1)'
        }}>
          <div style={{
            width: isMobile ? 64 : 80,
            height: isMobile ? 64 : 80,
            margin: `0 auto ${isMobile ? 20 : 24}px`,
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 25px rgba(245, 87, 108, 0.3)'
          }}>
            <Shield size={isMobile ? 32 : 40} style={{ color: 'white' }} />
          </div>
          <h2 style={{ fontSize: isMobile ? 22 : 28, fontWeight: 700, marginBottom: 12, color: '#1a202c' }}>Access Denied</h2>
          <p style={{ fontSize: isMobile ? 14 : 16, color: '#64748b', marginBottom: isMobile ? 24 : 32, lineHeight: 1.6 }}>
            You don't have permission to access the admin panel. Please contact a system administrator.
          </p>
          <button 
            onClick={onClose}
            style={{
              padding: isMobile ? '12px 28px' : '14px 32px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              border: 'none',
              borderRadius: 12,
              cursor: 'pointer',
              fontSize: isMobile ? 14 : 15,
              fontWeight: 600,
              transition: 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 160ms cubic-bezier(0.23, 1, 0.32, 1)',
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              width: isMobile ? '100%' : 'auto'
            }}
            onMouseEnter={(e) => {
              if (!isMobile) {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.5)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isMobile) {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
              }
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.transform = 'translateY(0) scale(0.97)';
            }}
            onMouseUp={(e) => {
              e.currentTarget.style.transform = isMobile ? 'scale(1)' : 'translateY(-2px) scale(1)';
            }}
          >
            Return to Profile
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      zIndex: 9999,
      overflow: 'hidden'
    }}>
      {/* Animated Background Pattern */}
      <div style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.4,
        backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(102, 126, 234, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(118, 75, 162, 0.3) 0%, transparent 50%)',
        animation: 'pulse 8s cubic-bezier(0.4, 0, 0.6, 1) infinite'
      }} />

      <div style={{
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        maxWidth: 1400,
        margin: '0 auto',
        padding: isMobile ? 12 : 24,
        transform: mounted ? 'translateY(0)' : 'translateY(20px)',
        opacity: mounted ? 1 : 0,
        transition: 'all 700ms cubic-bezier(0.23, 1, 0.32, 1)'
      }}>
        {/* Premium Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px)',
          borderRadius: isMobile ? 16 : 20,
          padding: isMobile ? '16px 20px' : '20px 32px',
          marginBottom: isMobile ? 12 : 24,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          alignItems: isMobile ? 'stretch' : 'center',
          gap: isMobile ? 12 : 20,
          boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 1px rgba(255,255,255,0.8)',
          border: '1px solid rgba(255,255,255,0.4)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
            <button 
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                background: 'rgba(102, 126, 234, 0.1)',
                border: 'none',
                borderRadius: 10,
                padding: isMobile ? '8px 14px' : '10px 18px',
                cursor: 'pointer',
                color: '#667eea',
                fontSize: isMobile ? 13 : 14,
                fontWeight: 600,
                transition: 'all 200ms cubic-bezier(0.23, 1, 0.32, 1)',
                flexShrink: 0
              }}
              onMouseDown={(e) => {
                e.currentTarget.style.transform = 'scale(0.97)';
              }}
              onMouseUp={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              <ChevronLeft size={16} />
              {!isMobile && 'Back'}
            </button>
            
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ 
                fontSize: isMobile ? 20 : 28, 
                fontWeight: 700, 
                margin: 0,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                whiteSpace: isMobile ? 'nowrap' : 'normal',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                Admin {!isMobile && 'Control Center'}
              </h1>
              {!isMobile && (
                <p style={{ fontSize: 14, color: '#64748b', margin: '4px 0 0', fontWeight: 500 }}>
                  Manage users, permissions, and system activity
                </p>
              )}
            </div>
          </div>
          
          {(isSuperAdmin || isAdmin) && (
            <div style={{
              padding: isMobile ? '6px 16px' : '8px 20px',
              background: isSuperAdmin 
                ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' 
                : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              borderRadius: 10,
              fontSize: isMobile ? 11 : 13,
              fontWeight: 700,
              letterSpacing: '0.5px',
              textTransform: 'uppercase',
              boxShadow: isSuperAdmin 
                ? '0 4px 15px rgba(245, 87, 108, 0.3)' 
                : '0 4px 15px rgba(102, 126, 234, 0.3)',
              textAlign: 'center',
              alignSelf: isMobile ? 'flex-start' : 'center'
            }}>
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </div>
          )}
        </div>

        {/* Navigation Tabs */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.7)',
          backdropFilter: 'blur(20px)',
          borderRadius: isMobile ? 16 : 20,
          padding: isMobile ? 8 : 12,
          marginBottom: isMobile ? 12 : 24,
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? 6 : 8,
          boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 1px rgba(255,255,255,0.8)',
          border: '1px solid rgba(255,255,255,0.4)',
          overflow: 'auto'
        }}>
          {(['users', 'parents', ...(isSuperAdmin ? ['admins'] : []), 'activity'] as Section[]).map((section) => {
            const isActive = activeSection === section;
            const Icon = section === 'users' ? Users : section === 'parents' ? Link : section === 'admins' ? Shield : Activity;
            const label = section.charAt(0).toUpperCase() + section.slice(1);
            
            return (
              <button
                key={section}
                onClick={() => setActiveSection(section)}
                style={{
                  flex: isMobile ? 'none' : 1,
                  width: isMobile ? '100%' : 'auto',
                  minWidth: isMobile ? 'auto' : 140,
                  padding: isMobile ? '12px 20px' : '14px 24px',
                  background: isActive 
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                    : 'transparent',
                  color: isActive ? 'white' : '#64748b',
                  border: 'none',
                  borderRadius: isMobile ? 12 : 14,
                  cursor: 'pointer',
                  fontSize: isMobile ? 14 : 15,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: isMobile ? 'flex-start' : 'center',
                  gap: 10,
                  transition: 'all 300ms cubic-bezier(0.23, 1, 0.32, 1)',
                  boxShadow: isActive ? '0 6px 20px rgba(102, 126, 234, 0.4)' : 'none',
                  transform: isActive && !isMobile ? 'translateY(-2px)' : 'translateY(0)'
                }}
                onMouseDown={(e) => {
                  e.currentTarget.style.transform = 'scale(0.97)';
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = isActive && !isMobile ? 'translateY(-2px) scale(1)' : 'scale(1)';
                }}
              >
                <Icon size={18} />
                {label}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div style={{
          flex: 1,
          background: 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(20px)',
          borderRadius: isMobile ? 16 : 20,
          padding: isMobile ? 16 : 32,
          overflow: 'auto',
          boxShadow: '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 1px rgba(255,255,255,0.8)',
          border: '1px solid rgba(255,255,255,0.4)',
          minHeight: 0
        }}>
          {activeSection === 'users' && (
            <div>
              <div style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, marginBottom: isMobile ? 16 : 24, color: '#1a202c' }}>
                User Accounts
              </div>
              <div style={{ color: '#64748b', fontSize: isMobile ? 14 : 16 }}>User management interface coming soon...</div>
            </div>
          )}
          
          {activeSection === 'parents' && (
            <ParentManagementSectionPremium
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
              isMobile={isMobile}
            />
          )}
          
          {activeSection === 'admins' && isSuperAdmin && (
            <div>
              <div style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, marginBottom: isMobile ? 16 : 24, color: '#1a202c' }}>
                Admin Management
              </div>
              <div style={{ color: '#64748b', fontSize: isMobile ? 14 : 16 }}>Admin management interface coming soon...</div>
            </div>
          )}
          
          {activeSection === 'activity' && (
            <div>
              <div style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, marginBottom: isMobile ? 16 : 24, color: '#1a202c' }}>
                Activity History
              </div>
              <div style={{ color: '#64748b', fontSize: isMobile ? 14 : 16 }}>Activity logs coming soon...</div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.4;
          }
          50% {
            opacity: 0.6;
          }
        }
        
        @media (max-width: 767px) {
          * {
            -webkit-tap-highlight-color: transparent;
          }
        }
      `}</style>
    </div>
  );
}

// Parent Management Section with Responsive Design
function ParentManagementSectionPremium(props: any) {
  const { users, loading, searchTerm, setSearchTerm, parentLinks, students, profiles, generateLinkingCode, manualLinkParentStudent, removeParentStudentLink, getActiveLinkingCodes, isMobile } = props;

  const [showLinkModal, setShowLinkModal] = React.useState(false);
  const [linkingParent, setLinkingParent] = React.useState<User | null>(null);
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>('');
  const [studentSearchTerm, setStudentSearchTerm] = React.useState<string>('');

  const getLinkedStudents = (parentId: string) => {
    return parentLinks.filter((link: any) => link.parent_id === parentId).map((link: any) => students.find((s: any) => s.id === link.student_id)).filter(Boolean);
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
      <div style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, marginBottom: isMobile ? 16 : 24, color: '#1a202c' }}>
        Parent Management
      </div>

      {/* Premium Search Bar */}
      <div style={{
        background: 'rgba(255, 255, 255, 0.8)',
        backdropFilter: 'blur(10px)',
        borderRadius: isMobile ? 12 : 16,
        padding: 6,
        marginBottom: isMobile ? 16 : 24,
        boxShadow: '0 4px 20px rgba(0,0,0,0.06), inset 0 1px 1px rgba(255,255,255,0.9)',
        border: '1px solid rgba(255,255,255,0.6)'
      }}>
        <div style={{ position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#667eea' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isMobile ? "Search parents..." : "Search parents by name or email..."}
            style={{
              width: '100%',
              padding: isMobile ? '12px 12px 12px 44px' : '14px 14px 14px 48px',
              border: 'none',
              borderRadius: isMobile ? 10 : 12,
              fontSize: isMobile ? 14 : 15,
              background: 'transparent',
              color: '#1a202c',
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: isMobile ? 48 : 64, color: '#64748b', fontSize: isMobile ? 14 : 16 }}>
          Loading parents...
        </div>
      ) : users.length === 0 ? (
        <div style={{ textAlign: 'center', padding: isMobile ? 48 : 64, color: '#64748b', fontSize: isMobile ? 14 : 16 }}>
          No parents found
        </div>
      ) : (
        <div style={{ display: 'grid', gap: isMobile ? 12 : 20 }}>
          {users.map((parent: User, index: number) => {
            const linkedStudents = getLinkedStudents(parent.user_id);
            return (
              <div 
                key={parent.user_id}
                style={{
                  background: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(10px)',
                  borderRadius: isMobile ? 14 : 20,
                  padding: isMobile ? 16 : 24,
                  boxShadow: '0 6px 24px rgba(0,0,0,0.08), inset 0 1px 1px rgba(255,255,255,0.9)',
                  border: '1px solid rgba(255,255,255,0.6)',
                  transform: 'translateY(0)',
                  opacity: 1,
                  animation: `slideIn 400ms cubic-bezier(0.23, 1, 0.32, 1) ${index * 50}ms backwards`
                }}
              >
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'start', gap: 12, marginBottom: isMobile ? 16 : 20 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: isMobile ? 16 : 18, fontWeight: 700, marginBottom: 6, color: '#1a202c', wordBreak: 'break-word' }}>
                      {parent.full_name}
                    </div>
                    <div style={{ fontSize: isMobile ? 13 : 14, color: '#64748b', fontWeight: 500, wordBreak: 'break-all' }}>
                      {parent.email}
                    </div>
                  </div>
                  {parent.disabled_at && (
                    <span style={{
                      padding: '6px 14px',
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      color: 'white',
                      borderRadius: 8,
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.5px',
                      textTransform: 'uppercase',
                      flexShrink: 0,
                      alignSelf: isMobile ? 'flex-start' : 'center'
                    }}>
                      Disabled
                    </span>
                  )}
                </div>
                
                <div style={{
                  marginTop: isMobile ? 16 : 20,
                  paddingTop: isMobile ? 16 : 20,
                  borderTop: '1px solid rgba(102, 126, 234, 0.1)'
                }}>
                  <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: isMobile ? 10 : 0, marginBottom: 16 }}>
                    <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                      Linked Students ({linkedStudents.length})
                    </div>
                    <button
                      onClick={() => {
                        setLinkingParent(parent);
                        setShowLinkModal(true);
                      }}
                      style={{
                        padding: isMobile ? '10px 18px' : '10px 20px',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 10,
                        cursor: 'pointer',
                        fontSize: isMobile ? 13 : 14,
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        transition: 'all 200ms cubic-bezier(0.23, 1, 0.32, 1)',
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                        width: isMobile ? '100%' : 'auto',
                        justifyContent: 'center'
                      }}
                      onMouseDown={(e) => {
                        e.currentTarget.style.transform = 'scale(0.97)';
                      }}
                      onMouseUp={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      <Link size={16} />
                      Link Student
                    </button>
                  </div>
                  
                  {linkedStudents.length === 0 ? (
                    <div style={{ fontSize: isMobile ? 13 : 14, color: '#94a3b8', fontStyle: 'italic', padding: '16px 0' }}>
                      No students linked yet
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      {linkedStudents.map((student: any) => (
                        <div
                          key={student.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: isMobile ? '8px 14px' : '10px 16px',
                            background: 'rgba(102, 126, 234, 0.1)',
                            borderRadius: 10,
                            fontSize: isMobile ? 13 : 14,
                            fontWeight: 600,
                            color: '#667eea',
                            flexShrink: 0
                          }}
                        >
                          <span style={{ wordBreak: 'break-word' }}>{student.full_name}</span>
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
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              color: '#f5576c',
                              padding: 0,
                              display: 'flex',
                              transition: 'transform 160ms cubic-bezier(0.23, 1, 0.32, 1)',
                              flexShrink: 0
                            }}
                            onMouseDown={(e) => {
                              e.currentTarget.style.transform = 'scale(0.9)';
                            }}
                            onMouseUp={(e) => {
                              e.currentTarget.style.transform = 'scale(1)';
                            }}
                          >
                            <XCircle size={isMobile ? 16 : 18} />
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

      {/* Premium Link Modal - Mobile Responsive */}
      {showLinkModal && linkingParent && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: isMobile ? 'flex-end' : 'center',
          justifyContent: 'center',
          zIndex: 10000,
          padding: isMobile ? 0 : 24,
          animation: 'fadeIn 300ms cubic-bezier(0.23, 1, 0.32, 1)'
        }}>
          <div style={{
            background: 'rgba(255, 255, 255, 0.98)',
            backdropFilter: 'blur(20px)',
            borderRadius: isMobile ? '24px 24px 0 0' : 24,
            padding: isMobile ? 24 : 32,
            maxWidth: isMobile ? '100%' : 540,
            width: '100%',
            maxHeight: isMobile ? '90vh' : '85vh',
            overflow: 'auto',
            boxShadow: '0 20px 60px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.9)',
            border: '1px solid rgba(255,255,255,0.6)',
            animation: isMobile ? 'slideUpMobile 400ms cubic-bezier(0.23, 1, 0.32, 1)' : 'slideUp 400ms cubic-bezier(0.23, 1, 0.32, 1)'
          }}>
            <h3 style={{ fontSize: isMobile ? 20 : 24, fontWeight: 700, marginBottom: 8, color: '#1a202c' }}>
              Link Student to Parent
            </h3>
            <p style={{ fontSize: isMobile ? 14 : 15, color: '#64748b', marginBottom: isMobile ? 20 : 28, lineHeight: 1.6 }}>
              Select a student to link with <strong style={{ color: '#667eea' }}>{linkingParent.full_name}</strong>
            </p>

            {/* Search Bar */}
            <div style={{ marginBottom: isMobile ? 16 : 20 }}>
              <label style={{ display: 'block', fontSize: isMobile ? 12 : 14, fontWeight: 700, marginBottom: 10, color: '#1a202c', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                Search Students
              </label>
              <div style={{
                position: 'relative',
                background: 'rgba(102, 126, 234, 0.05)',
                borderRadius: 12,
                border: '1px solid rgba(102, 126, 234, 0.1)'
              }}>
                <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#667eea' }} />
                <input
                  type="text"
                  value={studentSearchTerm}
                  onChange={(e) => setStudentSearchTerm(e.target.value)}
                  placeholder="Type to search students..."
                  style={{
                    width: '100%',
                    padding: isMobile ? '12px 12px 12px 44px' : '14px 14px 14px 46px',
                    border: 'none',
                    borderRadius: 12,
                    fontSize: isMobile ? 14 : 15,
                    background: 'transparent',
                    outline: 'none',
                    color: '#1a202c'
                  }}
                />
              </div>
            </div>

            {/* Student Selection */}
            <div style={{ marginBottom: isMobile ? 20 : 28 }}>
              <label style={{ display: 'block', fontSize: isMobile ? 12 : 14, fontWeight: 700, marginBottom: 10, color: '#1a202c', letterSpacing: '0.3px', textTransform: 'uppercase' }}>
                Select Student
              </label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                style={{
                  width: '100%',
                  padding: isMobile ? 12 : 14,
                  border: '1px solid rgba(102, 126, 234, 0.2)',
                  borderRadius: 12,
                  fontSize: isMobile ? 14 : 15,
                  maxHeight: isMobile ? 180 : 240,
                  background: 'rgba(102, 126, 234, 0.05)',
                  color: '#1a202c',
                  outline: 'none',
                  cursor: 'pointer'
                }}
                size={isMobile ? 6 : 8}
              >
                <option value="">-- Choose a student --</option>
                {getFilteredStudents().map((student: any) => (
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
                <p style={{ fontSize: isMobile ? 12 : 13, color: '#94a3b8', marginTop: 10, fontStyle: 'italic' }}>
                  No students found matching "{studentSearchTerm}"
                </p>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: isMobile ? 'column-reverse' : 'row', gap: 12, justifyContent: 'flex-end' }}>
              <button
                onClick={() => {
                  setShowLinkModal(false);
                  setLinkingParent(null);
                  setSelectedStudentId('');
                  setStudentSearchTerm('');
                }}
                style={{
                  padding: isMobile ? '14px 24px' : '12px 24px',
                  background: 'rgba(100, 116, 139, 0.1)',
                  color: '#64748b',
                  border: 'none',
                  borderRadius: 12,
                  cursor: 'pointer',
                  fontSize: isMobile ? 14 : 15,
                  fontWeight: 600,
                  transition: 'all 160ms cubic-bezier(0.23, 1, 0.32, 1)',
                  width: isMobile ? '100%' : 'auto'
                }}
                onMouseDown={(e) => {
                  e.currentTarget.style.transform = 'scale(0.97)';
                }}
                onMouseUp={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLinkStudent}
                disabled={!selectedStudentId}
                style={{
                  padding: isMobile ? '14px 32px' : '12px 32px',
                  background: selectedStudentId 
                    ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                    : 'rgba(203, 213, 225, 0.5)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 12,
                  cursor: selectedStudentId ? 'pointer' : 'not-allowed',
                  fontSize: isMobile ? 14 : 15,
                  fontWeight: 600,
                  transition: 'all 200ms cubic-bezier(0.23, 1, 0.32, 1)',
                  boxShadow: selectedStudentId ? '0 4px 15px rgba(102, 126, 234, 0.4)' : 'none',
                  width: isMobile ? '100%' : 'auto'
                }}
                onMouseDown={(e) => {
                  if (selectedStudentId) {
                    e.currentTarget.style.transform = 'scale(0.97)';
                  }
                }}
                onMouseUp={(e) => {
                  if (selectedStudentId) {
                    e.currentTarget.style.transform = 'scale(1)';
                  }
                }}
              >
                Link Student
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(40px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes slideUpMobile {
          from {
            opacity: 0;
            transform: translateY(100%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
