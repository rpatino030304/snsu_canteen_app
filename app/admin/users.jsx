import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const GREEN = '#43ff00';
const BASE_URL = 'http://192.168.1.5:4000';

const ROLES = ['STUDENT', 'STAFF', 'ADMIN'];

export default function UsersScreen() {
	const router = useRouter();
	const [users, setUsers] = useState([]);
	const [showCredit, setShowCredit] = useState(false);
	const [selectedId, setSelectedId] = useState(null);
	const [amount, setAmount] = useState('');
	const [showAddUser, setShowAddUser] = useState(false);
	const [newUserName, setNewUserName] = useState('');
	const [newUserEmail, setNewUserEmail] = useState('');
	const [newUserPassword, setNewUserPassword] = useState('');
	const [newUserRole, setNewUserRole] = useState('STUDENT');
	const [addEmailError, setAddEmailError] = useState('');
	const [showEditUser, setShowEditUser] = useState(false);
	const [editingUser, setEditingUser] = useState(null);
	const [editUserEmail, setEditUserEmail] = useState('');
	const [editUserPassword, setEditUserPassword] = useState('');
	const [editUserRole, setEditUserRole] = useState('STUDENT');
	const [editUserName, setEditUserName] = useState('');
	const [editEmailError, setEditEmailError] = useState('');
	const [searchQuery, setSearchQuery] = useState('');
	const [filteredUsers, setFilteredUsers] = useState([]);
	const [selectedRole, setSelectedRole] = useState('ALL');

	const loadUsers = async () => {
		try {
			const res = await fetch(`${BASE_URL}/users`);
			if (!res.ok) return;
			const data = await res.json();
			const list = Array.isArray(data?.users) ? data.users : [];
			// Map API rows to UI shape (ensure id, name, balance, email, role)
			const usersList = list.map((u) => ({ 
				id: u.id, 
				name: u.name, 
				balance: Number(u.balance ?? 0),
				email: u.email,
				role: u.role
			}));
			setUsers(usersList);
			// Reverse so newest users appear first (at top)
			setFilteredUsers([...usersList].reverse());
		} catch (e) {
			// ignore for now
		}
	};

	useEffect(() => {
		loadUsers();
	}, []);

	const handleLogout = () => {
		try { if (typeof localStorage !== 'undefined') localStorage.removeItem('currentUser'); } catch {}
		router.replace('/');
	};

	const selectedUser = users.find((u) => u.id === selectedId) || null;

	const openCredit = (id) => {
		setSelectedId(id);
		setAmount('');
		setShowCredit(true);
	};

	const confirmCredit = async () => {
		const numeric = parseInt(String(amount), 10) || 0;
		if (!selectedId || numeric <= 0) {
			setShowCredit(false);
			return;
		}
		try {
			// Try POST first
			const res = await fetch(`${BASE_URL}/users/${selectedId}/credit`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ amount: numeric }),
			});
			if (!res.ok) {
				// Fallback to GET with query params
				await fetch(`${BASE_URL}/users/${selectedId}/credit?amount=${numeric}`);
			}
			await loadUsers();
		} catch (e) {
			await loadUsers();
		} finally {
			setShowCredit(false);
		}
	};

	const openAddUser = () => {
		setNewUserName('');
		setNewUserEmail('');
		setNewUserPassword('');
		setNewUserRole('STUDENT');
		setAddEmailError('');
		setShowAddUser(true);
	};

	const openEditUser = (user) => {
		setEditingUser(user);
		setEditUserName(user.name);
		setEditUserEmail(user.email);
		setEditUserPassword(user.password || '');
		setEditUserRole(user.role);
		setEditEmailError('');
		setShowEditUser(true);
	};

	const confirmAddUser = async () => {
		const trimmedName = newUserName.trim();
		const trimmedEmail = newUserEmail.trim();
		const trimmedPassword = newUserPassword.trim();
		if (!trimmedName || !trimmedEmail || !trimmedPassword) {
			setShowAddUser(false);
			return;
		}
		// Enforce institutional email domain
		if (!/@ssct\.edu\.ph$/i.test(trimmedEmail)) {
			setAddEmailError('Email must end with @ssct.edu.ph');
			return;
		}
		try {
			const res = await fetch(`${BASE_URL}/users`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ 
					name: trimmedName,
					email: trimmedEmail, 
					password: trimmedPassword,
					role: newUserRole
				}),
			});
			if (!res.ok) {
				throw new Error('Failed to add user');
			}
			const data = await res.json();
			const created = data?.user;
			if (created) await loadUsers();
		} catch (e) {
			// No-op simple error handling for now
		} finally {
			setShowAddUser(false);
		}
	};

	const confirmEditUser = async () => {
		const trimmedName = editUserName.trim();
		const trimmedEmail = editUserEmail.trim();
		const trimmedPassword = editUserPassword.trim();
		if (!trimmedName || !trimmedEmail || !trimmedPassword || !editingUser) {
			setShowEditUser(false);
			return;
		}
		// Enforce institutional email domain on edit as well
		if (!/@ssct\.edu\.ph$/i.test(trimmedEmail)) {
			setEditEmailError('Email must end with @ssct.edu.ph');
			return;
		}
		try {
			const res = await fetch(`${BASE_URL}/users/${editingUser.id}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ 
					name: trimmedName,
					email: trimmedEmail, 
					password: trimmedPassword,
					role: editUserRole
				}),
			});
			if (!res.ok) {
				throw new Error('Failed to update user');
			}
			await loadUsers();
		} catch (e) {
			// No-op simple error handling for now
		} finally {
			setShowEditUser(false);
			setEditingUser(null);
		}
	};

	const handleSearch = (query) => {
		setSearchQuery(query);
		if (!query.trim()) {
			applyFilters(users, selectedRole);
			return;
		}
		
		const filtered = users.filter(user => {
			const searchLower = query.toLowerCase();
			const nameLower = user.name.toLowerCase();
			const emailLower = user.email.toLowerCase();
			
			// Search by name or email (including partial matches)
			return nameLower.includes(searchLower) || emailLower.includes(searchLower);
		});
		
		applyFilters(filtered, selectedRole);
	};

	const handleRoleFilter = (role) => {
		setSelectedRole(role);
		applyFilters(users, role);
	};

	const applyFilters = (userList, roleFilter) => {
		let filtered = userList;
		
		if (roleFilter !== 'ALL') {
			filtered = userList.filter(user => user.role === roleFilter);
		}
		
		// Reverse the array so newest users appear first (at top)
		setFilteredUsers([...filtered].reverse());
	};

	const getRoleColor = (role) => {
		switch (role) {
			case 'ADMIN': return '#ff4444';
			case 'STAFF': return '#ffaa00';
			case 'STUDENT': return '#44aa44';
			default: return '#666';
		}
	};

	const getRoleIcon = (role) => {
		switch (role) {
			case 'ADMIN': return '👑';
			case 'STAFF': return '👨‍💼';
			case 'STUDENT': return '🎓';
			default: return '👤';
		}
	};

	return (
		<View style={styles.container}>
			<View style={styles.sidebar}>
				<Text style={styles.sidebarTitle}>ADMIN</Text>
				{(() => {
					let displayName = 'USER';
					try {
						const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('currentUser') : null;
						const user = raw ? JSON.parse(raw) : null;
						displayName = user?.name || 'USER';
					} catch {}
					return (
						<View style={styles.profileRow}>
							<Text style={styles.profileName} numberOfLines={1}>{displayName}</Text>
							<View style={styles.profileAvatar}><Text style={styles.profileAvatarIcon}>👤</Text></View>
						</View>
					);
				})()}
				<TouchableOpacity style={styles.navItem} onPress={() => router.push('/admin/admindashboard')}><Text style={styles.navText}>Dashboard</Text></TouchableOpacity>
				<TouchableOpacity style={styles.navItem} onPress={() => router.push('/admin/adminorders')}><Text style={styles.navText}>Orders</Text></TouchableOpacity>
				<TouchableOpacity style={StyleSheet.compose(styles.navItem, styles.activeItem)}><Text style={StyleSheet.compose(styles.navText, styles.activeText)}>Users</Text></TouchableOpacity>
				<TouchableOpacity style={styles.navItem} onPress={() => router.push('/admin/canteenadmin')}><Text style={styles.navText}>Canteen</Text></TouchableOpacity>
				<TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}><Text style={styles.logoutText}>Logout</Text></TouchableOpacity>
				
			</View>

			<ScrollView style={styles.main} contentContainerStyle={styles.mainContent}>
				<Text style={styles.header}>USERS MANAGEMENT</Text>
				
				{/* Role Filter Tabs */}
				<View style={styles.roleFilterContainer}>
					{['ALL', 'STUDENT', 'STAFF', 'ADMIN'].map((role) => (
						<TouchableOpacity
							key={role}
							style={[
								styles.roleFilterTab,
								selectedRole === role && styles.roleFilterTabActive
							]}
							onPress={() => handleRoleFilter(role)}
						>
							<Text style={[
								styles.roleFilterText,
								selectedRole === role && styles.roleFilterTextActive
							]}>
								{role}
							</Text>
						</TouchableOpacity>
					))}
				</View>

				<View style={styles.toolbar}>
					<View style={styles.searchContainer}>
						<Text style={styles.searchIcon}>🔍</Text>
						<TextInput
							style={styles.searchInput}
							placeholder="Search by name or email..."
							placeholderTextColor="#bdbdbd"
							value={searchQuery}
							onChangeText={handleSearch}
						/>
					</View>
					<TouchableOpacity style={styles.addBtn} onPress={openAddUser}><Text style={styles.addLabel}>ADD USER</Text></TouchableOpacity>
				</View>
				
				{filteredUsers.map((u, idx) => (
					<View key={u.id} style={styles.row}>
						<View style={styles.userInfo}>
							<Text style={styles.roleIcon}>{getRoleIcon(u.role)}</Text>
							<View style={styles.userDetails}>
								<Text style={styles.rowText}>{`${idx + 1}.  ${u.name}`}</Text>
								<Text style={styles.emailText}>{u.email}</Text>
								<Text style={[styles.roleText, { color: getRoleColor(u.role) }]}>{u.role}</Text>
							</View>
						</View>
						<Text style={styles.balanceText}>{`BALANCE: ${Number(u.balance ?? 0)}`}</Text>
						<View style={styles.actions}>
							<TouchableOpacity style={styles.creditBtn} onPress={() => openCredit(u.id)}><Text style={styles.actionLabel}>CREDIT</Text></TouchableOpacity>
							<TouchableOpacity style={styles.editBtn} onPress={() => openEditUser(u)}><Text style={styles.actionLabel}>EDIT</Text></TouchableOpacity>
						<TouchableOpacity style={[styles.editBtn, { backgroundColor: '#ff2a2a' }]} onPress={async () => {
							try {
								if (typeof confirm === 'function') {
									if (!confirm('Delete this user?')) return;
								}
								await fetch(`${BASE_URL}/users/${u.id}`, { method: 'DELETE' });
								await loadUsers();
							} catch {}
						}}><Text style={styles.actionLabel}>DELETE</Text></TouchableOpacity>
						</View>
					</View>
				))}
			</ScrollView>

			{/* Credit Modal */}
			<Modal visible={showCredit} transparent animationType="fade">
				<View style={styles.modalOverlay}>
					<View style={styles.modalCard}>
						<Text style={styles.modalTitle}>CREDIT</Text>
						{selectedUser && (
							<View style={{ marginBottom: 12 }}>
								<Text style={styles.metaText}>{`NAME: ${selectedUser.name}`}</Text>
								<Text style={styles.metaText}>{`ROLE: ${selectedUser.role}`}</Text>
								<Text style={styles.metaText}>{`BALANCE: ${Number(selectedUser.balance ?? 0)}`}</Text>
							</View>
						)}
						<TextInput
							style={styles.input}
							keyboardType="number-pad"
							placeholder="0"
							placeholderTextColor="#bdbdbd"
							value={amount}
							onChangeText={(txt) => setAmount(txt.replace(/[^0-9]/g, ''))}
						/>
						<View style={styles.modalActions}>
							<TouchableOpacity style={styles.confirmBtn} onPress={confirmCredit}><Text style={styles.confirmLabel}>CONFIRM</Text></TouchableOpacity>
							<TouchableOpacity style={styles.cancelBtn} onPress={() => setShowCredit(false)}><Text style={styles.confirmLabel}>CANCEL</Text></TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>

			{/* Add User Modal */}
			<Modal visible={showAddUser} transparent animationType="fade">
				<View style={styles.modalOverlay}>
					<View style={styles.modalCard}>
					<Text style={styles.modalTitle}>ADD USER</Text>
					<Text style={styles.metaText}>NAME</Text>
					<TextInput
						style={styles.input}
						placeholder="Full name"
						placeholderTextColor="#bdbdbd"
						value={newUserName}
						onChangeText={setNewUserName}
					/>
						<Text style={styles.metaText}>EMAIL</Text>
						<TextInput
							style={styles.input}
							keyboardType="email-address"
							autoCapitalize="none"
							placeholder="user@ssct.edu.ph"
							placeholderTextColor="#bdbdbd"
							value={newUserEmail}
							onChangeText={(t) => {
								setNewUserEmail(t);
								setAddEmailError(/@ssct\.edu\.ph$/i.test(t.trim()) || t.trim() === '' ? '' : 'Email must end with @ssct.edu.ph');
							}}
						/>
						{!!addEmailError && <Text style={{ color: '#ff2a2a', fontWeight: '700', marginTop: -10, marginBottom: 8 }}>{addEmailError}</Text>}
						<Text style={styles.metaText}>PASSWORD</Text>
						<TextInput
							style={styles.input}
							secureTextEntry
							placeholder="Enter password"
							placeholderTextColor="#bdbdbd"
							value={newUserPassword}
							onChangeText={setNewUserPassword}
						/>
						<Text style={styles.metaText}>ROLE</Text>
						<View style={styles.roleSelector}>
							{ROLES.map((role) => (
								<TouchableOpacity
									key={role}
									style={[
										styles.roleOption,
										newUserRole === role && styles.roleOptionActive
									]}
									onPress={() => setNewUserRole(role)}
								>
									<Text style={[
										styles.roleOptionText,
										newUserRole === role && styles.roleOptionTextActive
									]}>
										{role}
									</Text>
								</TouchableOpacity>
							))}
						</View>
						<View style={styles.modalActions}>
							<TouchableOpacity style={styles.confirmBtn} onPress={confirmAddUser}><Text style={styles.confirmLabel}>ADD</Text></TouchableOpacity>
							<TouchableOpacity style={styles.cancelBtn} onPress={() => setShowAddUser(false)}><Text style={styles.confirmLabel}>CANCEL</Text></TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>

			{/* Edit User Modal */}
			<Modal visible={showEditUser} transparent animationType="fade">
				<View style={styles.modalOverlay}>
					<View style={styles.modalCard}>
						<Text style={styles.modalTitle}>EDIT USER</Text>
						{editingUser && (
							<View style={{ marginBottom: 12 }}>
								<Text style={styles.metaText}>{`NAME: ${editingUser.name}`}</Text>
								<Text style={styles.metaText}>{`ROLE: ${editingUser.role}`}</Text>
								<Text style={styles.metaText}>{`BALANCE: ${Number(editingUser.balance ?? 0)}`}</Text>
							</View>
						)}
					<Text style={styles.metaText}>NAME</Text>
					<TextInput
						style={styles.input}
						placeholder="Full name"
						placeholderTextColor="#bdbdbd"
						value={editUserName}
						onChangeText={setEditUserName}
					/>
						<Text style={styles.metaText}>EMAIL</Text>
						<TextInput
							style={styles.input}
							keyboardType="email-address"
							autoCapitalize="none"
							placeholder="user@example.com"
							placeholderTextColor="#bdbdbd"
								value={editUserEmail}
								onChangeText={(t) => {
									setEditUserEmail(t);
									setEditEmailError(/@ssct\.edu\.ph$/i.test(t.trim()) || t.trim() === '' ? '' : 'Email must end with @ssct.edu.ph');
								}}
						/>
							{!!editEmailError && <Text style={{ color: '#ff2a2a', fontWeight: '700', marginTop: -10, marginBottom: 8 }}>{editEmailError}</Text>}
						<Text style={styles.metaText}>PASSWORD</Text>
						<TextInput
							style={styles.input}
							secureTextEntry
							placeholder="Enter password"
							placeholderTextColor="#bdbdbd"
							value={editUserPassword}
							onChangeText={setEditUserPassword}
						/>
						<Text style={styles.metaText}>ROLE</Text>
						<View style={styles.roleSelector}>
							{ROLES.map((role) => (
								<TouchableOpacity
									key={role}
									style={[
										styles.roleOption,
										editUserRole === role && styles.roleOptionActive
									]}
									onPress={() => setEditUserRole(role)}
								>
									<Text style={[
										styles.roleOptionText,
										editUserRole === role && styles.roleOptionTextActive
									]}>
										{role}
									</Text>
								</TouchableOpacity>
							))}
						</View>
						<View style={styles.modalActions}>
							<TouchableOpacity style={styles.confirmBtn} onPress={confirmEditUser}><Text style={styles.confirmLabel}>UPDATE</Text></TouchableOpacity>
							<TouchableOpacity style={styles.cancelBtn} onPress={() => {
								setShowEditUser(false);
								setEditingUser(null);
							}}><Text style={styles.confirmLabel}>CANCEL</Text></TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, flexDirection: 'row', backgroundColor: '#f3f7f9' },
	sidebar: { width: 170, backgroundColor: GREEN, paddingTop: 16, paddingHorizontal: 12 },
	sidebarTitle: { color: '#0a0a0a', fontWeight: 'bold', marginBottom: 12 },
	navItem: { paddingVertical: 12, paddingHorizontal: 12, borderRadius: 18, marginVertical: 6 },
	activeItem: { backgroundColor: '#ffffffcc' },
	navText: { color: '#0a0a0a', fontWeight: '600' },
	activeText: { color: '#c6d800', fontWeight: '800' },
	main: { flex: 1 },
	mainContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 24 },
	header: { fontWeight: '800', color: '#a0a0a0', marginBottom: 8 },
	profileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffffcc', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8 },
	profileName: { fontWeight: '800', color: '#0a0a0a', flex: 1, marginRight: 8 },
	profileAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#dfe7d7' },
	profileAvatarIcon: { fontSize: 16 },
	logoutBtn: { marginTop: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#ff2a2a' },
	logoutText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
	roleFilterContainer: {
		flexDirection: 'row',
		marginBottom: 16,
		backgroundColor: '#fff',
		borderRadius: 8,
		padding: 4,
		borderWidth: 1,
		borderColor: '#bff4a8',
	},
	roleFilterTab: {
		flex: 1,
		paddingVertical: 8,
		paddingHorizontal: 12,
		borderRadius: 6,
		alignItems: 'center',
	},
	roleFilterTabActive: {
		backgroundColor: GREEN,
	},
	roleFilterText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#666',
	},
	roleFilterTextActive: {
		color: '#fff',
		fontWeight: '800',
	},
	toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
	searchContainer: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#fff',
		borderRadius: 20,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderWidth: 1,
		borderColor: '#bff4a8',
		flex: 1,
		marginRight: 12,
	},
	searchIcon: {
		fontSize: 16,
		marginRight: 8,
		color: '#666',
	},
	searchInput: {
		flex: 1,
		fontSize: 14,
		color: '#333',
	},
	row: { 
		flexDirection: 'row', 
		alignItems: 'center', 
		gap: 12, 
		padding: 12, 
		borderRadius: 8, 
		borderWidth: 1, 
		borderColor: '#bff4a8', 
		backgroundColor: '#fff', 
		marginBottom: 10 
	},
	userInfo: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
	},
	roleIcon: {
		fontSize: 20,
	},
	userDetails: {
		flex: 1,
	},
	rowText: { fontWeight: '700' },
	emailText: { fontSize: 12, color: '#666' },
	roleText: {
		fontSize: 12,
		fontWeight: '600',
		marginTop: 2,
	},
	balanceText: { fontWeight: '800' },
	actions: { flexDirection: 'row', gap: 8 },
	creditBtn: { backgroundColor: GREEN, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
	addBtn: { backgroundColor: '#1e90ff', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10 },
	addLabel: { color: '#fff', fontWeight: '800' },
	editBtn: { backgroundColor: '#ffcc00', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
	actionLabel: { color: '#fff', fontWeight: '800', fontSize: 12 },
	modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.15)', alignItems: 'center', justifyContent: 'center' },
	modalCard: { width: '85%', backgroundColor: '#fff', borderWidth: 2, borderColor: '#9cff64', borderRadius: 10, padding: 16 },
	modalTitle: { color: '#e5e500', fontWeight: '800', fontSize: 22, marginBottom: 10 },
	metaText: { fontWeight: '700', marginBottom: 4 },
	input: { height: 44, borderRadius: 10, borderWidth: 1, borderColor: '#ddd', paddingHorizontal: 14, marginBottom: 16 },
	roleSelector: {
		flexDirection: 'row',
		gap: 8,
		marginBottom: 16,
	},
	roleOption: {
		flex: 1,
		paddingVertical: 8,
		paddingHorizontal: 12,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#ddd',
		alignItems: 'center',
	},
	roleOptionActive: {
		backgroundColor: GREEN,
		borderColor: GREEN,
	},
	roleOptionText: {
		fontSize: 12,
		fontWeight: '600',
		color: '#666',
	},
	roleOptionTextActive: {
		color: '#fff',
		fontWeight: '800',
	},
	modalActions: { flexDirection: 'row', gap: 14, justifyContent: 'center' },
	confirmBtn: { backgroundColor: GREEN, paddingVertical: 10, paddingHorizontal: 24, borderRadius: 10 },
	cancelBtn: { backgroundColor: '#ff2a2a', paddingVertical: 10, paddingHorizontal: 24, borderRadius: 10 },
	confirmLabel: { color: '#fff', fontWeight: '800' },
});
