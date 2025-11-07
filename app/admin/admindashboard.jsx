import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminDashboard() {
	const router = useRouter();

	const BASE_URL = 'http://192.168.1.5:4000';
	const [totals, setTotals] = useState({ students: 0, items: 0, orders: 0, pendingOrders: 0, totalSales: 0 });
	const [allOrders, setAllOrders] = useState([]);
	const [allItems, setAllItems] = useState([]);
	const [timeframe, setTimeframe] = useState('DAY'); // DAY | WEEK | MONTH | YEAR
	const [bestSellerTimeframe, setBestSellerTimeframe] = useState('MONTH'); // MONTH | YEAR
	const [recentOrders, setRecentOrders] = useState([]);
	const [bestSellers, setBestSellers] = useState([]);
	const [loading, setLoading] = useState(false);

	const loadStats = async () => {
		try {
			setLoading(true);
			const [sRes, iRes, oRes] = await Promise.all([
				fetch(`${BASE_URL}/users`).then((r) => (r.ok ? r.json() : { users: [] })),
				fetch(`${BASE_URL}/items`).then((r) => (r.ok ? r.json() : { items: [] })),
				fetch(`${BASE_URL}/orders`).then((r) => (r.ok ? r.json() : { orders: [] })),
			]);
			const users = Array.isArray(sRes?.users) ? sRes.users : [];
			const items = Array.isArray(iRes?.items) ? iRes.items : [];
			const orders = Array.isArray(oRes?.orders) ? oRes.orders : [];

			const pendingOrders = orders.filter((o) => o.status === 'PENDING').length;
			const totalSales = orders
				.filter((o) => o.status === 'CONFIRMED')
				.reduce((sum, o) => sum + Number(o.total_amount ?? o.totalAmount ?? 0), 0);

			const recent = orders
				.slice()
				.sort((a, b) => new Date(b.created_at || b.createdAt || 0) - new Date(a.created_at || a.createdAt || 0))
				.slice(0, 5);

			setTotals({ students: users.length, items: items.length, orders: orders.length, pendingOrders, totalSales });
			setAllOrders(orders);
			setAllItems(items);
			setRecentOrders(recent);
		} catch (_) {
			// ignore
		} finally {
			setLoading(false);
		}
	};

	// Calculate best sellers based on timeframe
	const calculateBestSellers = (orders, items, timeframe) => {
		const now = new Date();
		const parseDate = (o) => new Date(o.created_at || o.createdAt || 0);
		
		// Filter orders by timeframe and status
		let filteredOrders = orders.filter((o) => {
			if (o.status !== 'CONFIRMED') return false;
			const orderDate = parseDate(o);
			
			if (timeframe === 'MONTH') {
				// Current month
				const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
				return orderDate >= monthStart;
			} else if (timeframe === 'YEAR') {
				// Current year
				const yearStart = new Date(now.getFullYear(), 0, 1);
				return orderDate >= yearStart;
			}
			return false;
		});

		// Aggregate items sold
		const itemCounts = {};
		filteredOrders.forEach((order) => {
			const orderItems = Array.isArray(order.items) ? order.items : [];
			orderItems.forEach((item) => {
				const itemName = item.name || '';
				const quantity = Number(item.quantity || 0);
				if (itemName && quantity > 0) {
					itemCounts[itemName] = (itemCounts[itemName] || 0) + quantity;
				}
			});
		});

		// Convert to array and sort by quantity (descending)
		const sellers = Object.entries(itemCounts)
			.map(([name, quantity]) => ({ name, quantity }))
			.sort((a, b) => b.quantity - a.quantity)
			.slice(0, 10); // Top 10

		return sellers;
	};

	// Update best sellers when orders, items, or timeframe changes
	useEffect(() => {
		if (allOrders.length > 0) {
			const sellers = calculateBestSellers(allOrders, allItems, bestSellerTimeframe);
			setBestSellers(sellers);
		}
	}, [allOrders, allItems, bestSellerTimeframe]);

	useEffect(() => {
		loadStats();
		const id = setInterval(loadStats, 10000);
		return () => clearInterval(id);
	}, []);

    // Auth + role guard
    useEffect(() => {
        (async () => {
            try {
                let raw = null;
                try { if (typeof localStorage !== 'undefined') raw = localStorage.getItem('currentUser'); } catch {}
                const user = raw ? JSON.parse(raw) : null;
                if (!user) {
                    router.replace('/');
                    return;
                }
                if (user.role !== 'ADMIN') {
                    router.replace('/admin/adminorders');
                }
            } catch {}
        })();
    }, []);

	const handleLogout = () => {
		try { if (typeof localStorage !== 'undefined') localStorage.removeItem('currentUser'); } catch {}
		router.replace('/');
	};

	return (
		<View style={styles.container}>
			{/* Sidebar */}
			<View style={styles.sidebar}>
				<Text style={styles.sidebarTitle}>ADMIN</Text>
				{/* User avatar + name */}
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
				<TouchableOpacity
					style={StyleSheet.compose(styles.navItem, styles.activeItem)}
					onPress={() => router.push('/admin/admindashboard')}
				>
					<Text style={StyleSheet.compose(styles.navText, styles.activeText)}>Dashboard</Text>
				</TouchableOpacity>
				<TouchableOpacity
					style={styles.navItem}
					onPress={() => router.push('/admin/adminorders')}
				>
					<Text style={styles.navText}>Orders</Text>
				</TouchableOpacity>
				{/* Users visible for ADMIN only; hide via simple check */}
				{(() => {
					try {
						const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('currentUser') : null;
						const user = raw ? JSON.parse(raw) : null;
						if (user?.role === 'ADMIN') {
							return (
								<TouchableOpacity style={styles.navItem} onPress={() => router.push('/admin/users')}>
									<Text style={styles.navText}>Users</Text>
								</TouchableOpacity>
							);
						}
					} catch {}
					return null;
				})()}
				<TouchableOpacity style={styles.navItem} onPress={() => router.push('/admin/canteenadmin')}>
					<Text style={styles.navText}>Canteen</Text>
				</TouchableOpacity>

				<TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
					<Text style={styles.logoutText}>Logout</Text>
				</TouchableOpacity>

			</View>

			{/* Main content */}
			<ScrollView style={styles.main} contentContainerStyle={styles.mainContent}>
				<Text style={styles.header}>DASHBOARD</Text>
				<View style={styles.cardsRow}>
					<View style={styles.statCard}>
						<View style={styles.iconPill}><Ionicons name="people" size={22} color="#0a0a0a" /></View>
						<Text style={styles.statValue}>{totals.students}</Text>
						<Text style={styles.statLabel}>Users</Text>
					</View>
					<View style={styles.statCard}>
						<View style={styles.iconPill}><Ionicons name="fast-food" size={22} color="#0a0a0a" /></View>
						<Text style={styles.statValue}>{totals.items}</Text>
						<Text style={styles.statLabel}>Items</Text>
					</View>
					<View style={styles.statCard}>
						<View style={styles.iconPill}><Ionicons name="cart" size={22} color="#0a0a0a" /></View>
						<Text style={styles.statValue}>{totals.orders}</Text>
						<Text style={styles.statLabel}>Orders</Text>
					</View>
					<View style={styles.statCard}>
						<View style={styles.iconPill}><Ionicons name="time" size={22} color="#0a0a0a" /></View>
						<Text style={styles.statValue}>{totals.pendingOrders}</Text>
						<Text style={styles.statLabel}>Pending</Text>
					</View>
				</View>

				<View style={styles.cardsRow}>
					<View style={StyleSheet.compose(styles.statCard, styles.salesCard)}>
						<View style={styles.iconPill}><Ionicons name="cash" size={22} color="#0a0a0a" /></View>
						<Text style={StyleSheet.compose(styles.statValue, styles.salesValue)}>₱ {totals.totalSales}</Text>
						<Text style={styles.statLabel}>Total Sales (Confirmed)</Text>
					</View>
				</View>

				{/* Sales Chart */}
				<View style={styles.bigPanel}>
					<View style={styles.chartHeaderRow}>
						<Text style={styles.panelTitle}>Sales</Text>
						<View style={styles.timeframeRow}>
							{['DAY','WEEK','MONTH','YEAR'].map((tf) => (
								<TouchableOpacity key={tf} style={StyleSheet.compose(styles.timeBtn, timeframe === tf && styles.timeBtnActive)} onPress={() => setTimeframe(tf)}>
									<Text style={StyleSheet.compose(styles.timeBtnText, timeframe === tf && styles.timeBtnTextActive)}>{tf}</Text>
								</TouchableOpacity>
							))}
						</View>
					</View>
					<BarChart data={buildSalesSeries(allOrders, timeframe)} height={240} />
				</View>

				{/* Best Seller Panel */}
				<View style={styles.bigPanel}>
					<View style={styles.chartHeaderRow}>
						<Text style={styles.panelTitle}>Best Seller</Text>
						<View style={styles.timeframeRow}>
							{['MONTH','YEAR'].map((tf) => (
								<TouchableOpacity key={tf} style={StyleSheet.compose(styles.timeBtn, bestSellerTimeframe === tf && styles.timeBtnActive)} onPress={() => setBestSellerTimeframe(tf)}>
									<Text style={StyleSheet.compose(styles.timeBtnText, bestSellerTimeframe === tf && styles.timeBtnTextActive)}>{tf}</Text>
								</TouchableOpacity>
							))}
						</View>
					</View>
					{loading && <Text style={styles.loadingText}>Loading...</Text>}
					{!loading && bestSellers.length === 0 && (
						<Text style={styles.emptyText}>No sales data available</Text>
					)}
					{!loading && bestSellers.map((seller, index) => (
						<View key={seller.name} style={styles.bestSellerRow}>
							<View style={styles.rankBadge}>
								<Text style={styles.rankText}>{index + 1}</Text>
							</View>
							<Text style={styles.bestSellerName} numberOfLines={1}>{seller.name}</Text>
							<Text style={styles.bestSellerQuantity}>{seller.quantity} sold</Text>
						</View>
					))}
				</View>

				<View style={styles.bigPanel}>
					<Text style={styles.panelTitle}>Recent Orders</Text>
					{loading && <Text style={styles.loadingText}>Loading...</Text>}
					{!loading && recentOrders.length === 0 && (
						<Text style={styles.emptyText}>No recent orders</Text>
					)}
					{!loading && recentOrders.map((o) => (
						<View key={String(o.id)} style={styles.orderRow}>
							<View style={styles.orderMeta}>
								<Ionicons name="receipt" size={16} color="#666" />
								<Text style={styles.orderId}>#{String(o.id).padStart(2, '0')}</Text>
							</View>
							<Text style={styles.orderName}>{o.student_name || o.studentName}</Text>
							<Text style={styles.orderAmount}>₱ {o.total_amount ?? o.totalAmount}</Text>
							<View style={StyleSheet.compose(styles.statusPill, o.status === 'PENDING' ? styles.pending : (o.status === 'CONFIRMED' ? styles.confirmed : styles.refunded))}>
								<Text style={styles.statusText}>{o.status}</Text>
							</View>
						</View>
					))}
				</View>
			</ScrollView>
		</View>
	);
}

const GREEN = '#43ff00';

// Build sales series for chart (confirmed orders only)
function buildSalesSeries(orders, timeframe) {
	const confirmed = Array.isArray(orders) ? orders.filter((o) => o.status === 'CONFIRMED') : [];
	const parseDate = (o) => new Date(o.created_at || o.createdAt || 0);
	const now = new Date();

	if (timeframe === 'DAY') {
		// Last 24 hours, grouped by hour
		const labels = Array.from({ length: 24 }, (_, i) => {
			const d = new Date(now);
			d.setHours(now.getHours() - (23 - i), 0, 0, 0);
			return `${String(d.getHours()).padStart(2, '0')}`;
		});
		const buckets = labels.map(() => 0);
		confirmed.forEach((o) => {
			const d = parseDate(o);
			const diffHrs = Math.floor((now - d) / (1000 * 60 * 60));
			if (diffHrs >= 0 && diffHrs < 24) {
				const index = 23 - diffHrs;
				buckets[index] += Number(o.total_amount ?? o.totalAmount ?? 0);
			}
		});
		return { labels, values: buckets };
	}

	if (timeframe === 'WEEK') {
		// Last 7 days
		const labels = Array.from({ length: 7 }, (_, i) => {
			const d = new Date(now);
			d.setDate(now.getDate() - (6 - i));
			return `${d.getMonth() + 1}/${d.getDate()}`;
		});
		const buckets = labels.map(() => 0);
		confirmed.forEach((o) => {
			const d = parseDate(o);
			const diffDays = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / (1000 * 60 * 60 * 24));
			if (diffDays >= 0 && diffDays < 7) {
				const index = 6 - diffDays;
				buckets[index] += Number(o.total_amount ?? o.totalAmount ?? 0);
			}
		});
		return { labels, values: buckets };
	}

	if (timeframe === 'MONTH') {
		// Last 30 days
		const labels = Array.from({ length: 30 }, (_, i) => {
			const d = new Date(now);
			d.setDate(now.getDate() - (29 - i));
			return `${d.getMonth() + 1}/${d.getDate()}`;
		});
		const buckets = labels.map(() => 0);
		confirmed.forEach((o) => {
			const d = parseDate(o);
			const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
			const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
			const diffDays = Math.floor((start - dd) / (1000 * 60 * 60 * 24));
			if (diffDays >= 0 && diffDays < 30) {
				const index = 29 - diffDays;
				buckets[index] += Number(o.total_amount ?? o.totalAmount ?? 0);
			}
		});
		return { labels, values: buckets };
	}

	// YEAR
	const labels = Array.from({ length: 12 }, (_, i) => {
		const d = new Date(now);
		d.setMonth(now.getMonth() - (11 - i));
		return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
	});
	const buckets = labels.map(() => 0);
	confirmed.forEach((o) => {
		const d = parseDate(o);
		const monthsDiff = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
		if (monthsDiff >= 0 && monthsDiff < 12) {
			const index = 11 - monthsDiff;
			buckets[index] += Number(o.total_amount ?? o.totalAmount ?? 0);
		}
	});
	return { labels, values: buckets };
}

function BarChart({ data, height = 140 }) {
	const values = Array.isArray(data?.values) ? data.values : [];
	const labels = Array.isArray(data?.labels) ? data.labels : [];
	const max = Math.max(1, ...values);
	return (
		<View style={styles.chartArea}>
			<View style={styles.chartBars}>
				{values.map((v, i) => {
					const h = Math.max(2, Math.round((v / max) * (height - 20)));
					return (
						<View key={i} style={styles.barItem}>
							<View style={[styles.bar, { height: h }]} />
							<Text style={styles.barLabel} numberOfLines={1}>{labels[i]}</Text>
						</View>
					);
				})}
			</View>
			<Text style={styles.chartTotal}>Total ₱ {values.reduce((a, b) => a + b, 0)}</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		flexDirection: 'row',
		backgroundColor: '#f3f7f9',
	},
	sidebar: {
		width: 170,
		backgroundColor: GREEN,
		paddingTop: 16,
		paddingHorizontal: 12,
	},
	sidebarTitle: {
		color: '#0a0a0a',
		fontWeight: 'bold',
		marginBottom: 12,
	},
	navItem: {
		paddingVertical: 12,
		paddingHorizontal: 12,
		borderRadius: 18,
		marginVertical: 6,
		backgroundColor: 'transparent',
	},
	activeItem: {
		backgroundColor: '#ffffffcc',
	},
	navText: {
		color: '#0a0a0a',
		fontWeight: '600',
	},
	activeText: {
		color: '#c6d800',
		fontWeight: '800',
	},
	main: {
		flex: 1,
	},
	mainContent: {
		paddingHorizontal: 16,
		paddingTop: 10,
		paddingBottom: 24,
	},
	header: {
		fontWeight: '800',
		color: '#e5e500',
		marginBottom: 8,
	},
	cardsRow: {
		flexDirection: 'row',
		gap: 16,
		marginBottom: 14,
	},
	statCard: {
		flexGrow: 1,
		flexBasis: 0,
		height: 110,
		backgroundColor: '#fff',
		borderRadius: 10,
		shadowColor: '#000',
		shadowOpacity: 0.05,
		shadowRadius: 6,
		elevation: 2,
		padding: 12,
		alignItems: 'flex-start',
		justifyContent: 'center',
	},
	iconPill: {
		backgroundColor: '#eaffea',
		borderRadius: 14,
		paddingHorizontal: 8,
		paddingVertical: 6,
		marginBottom: 6,
	},
	statValue: {
		fontWeight: '800',
		fontSize: 22,
		color: '#111',
	},
	statLabel: {
		fontWeight: '600',
		fontSize: 12,
		color: '#666',
	},
	salesCard: {
		flexBasis: '100%',
	},
	salesValue: {
		color: '#39b54a',
	},
	bigPanel: {
		backgroundColor: '#fff',
		borderRadius: 10,
		shadowColor: '#000',
		shadowOpacity: 0.05,
		shadowRadius: 6,
		elevation: 2,
		padding: 12,
		marginBottom: 14,
	},
	panelTitle: { fontWeight: '800', color: '#333', marginBottom: 8 },
	loadingText: { color: '#888', marginBottom: 6 },
	emptyText: { color: '#888' },
	orderRow: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingVertical: 10,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f1f1',
	},
	orderMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, width: 80 },
	orderId: { marginLeft: 6, color: '#555', fontWeight: '700' },
	orderName: { flex: 1, color: '#333', fontWeight: '600' },
	orderAmount: { width: 90, textAlign: 'right', fontWeight: '800', color: '#39b54a' },
	statusPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
	statusText: { fontWeight: '800', color: '#fff', fontSize: 12 },
	pending: { backgroundColor: '#ff9f1c' },
	confirmed: { backgroundColor: '#2ec4b6' },
	refunded: { backgroundColor: '#e71d36' },
	profileRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffffcc', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 8 },
	profileName: { fontWeight: '800', color: '#0a0a0a', flex: 1, marginRight: 8 },
	profileAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#dfe7d7' },
	profileAvatarIcon: { fontSize: 16 },
	// Chart styles
	chartHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
	chartArea: { marginTop: 8 },
	chartBars: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingVertical: 8 },
	barItem: { alignItems: 'center' },
	bar: { width: 16, backgroundColor: '#2ec4b6', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
	barLabel: { fontSize: 10, color: '#666', marginTop: 2, width: 28, textAlign: 'center' },
	chartTotal: { marginTop: 4, fontWeight: '700', color: '#333' },
	timeframeRow: { flexDirection: 'row', gap: 6 },
	timeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: '#f0f5f2' },
	timeBtnActive: { backgroundColor: '#e1ffd6' },
	timeBtnText: { fontWeight: '700', color: '#4b5563' },
	timeBtnTextActive: { color: '#064e3b' },
	logoutBtn: { marginTop: 8, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: '#ff2a2a' },
	logoutText: { color: '#fff', fontWeight: '800', textAlign: 'center' },
	// Best Seller styles
	bestSellerRow: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		paddingHorizontal: 8,
		borderBottomWidth: 1,
		borderBottomColor: '#f1f1f1',
		gap: 12,
	},
	rankBadge: {
		width: 32,
		height: 32,
		borderRadius: 16,
		backgroundColor: GREEN,
		alignItems: 'center',
		justifyContent: 'center',
	},
	rankText: {
		fontWeight: '800',
		color: '#fff',
		fontSize: 14,
	},
	bestSellerName: {
		flex: 1,
		fontWeight: '700',
		color: '#333',
		fontSize: 14,
	},
	bestSellerQuantity: {
		fontWeight: '800',
		color: '#39b54a',
		fontSize: 14,
		minWidth: 80,
		textAlign: 'right',
	},
});


