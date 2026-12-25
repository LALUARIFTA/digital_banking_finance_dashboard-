export const AVATARS = {
  user: './avatars/user.jpg',
  courtney: './avatars/courtney.jpg',
  jerome: './avatars/jerome.jpg',
  cody: './avatars/cody.jpg',
  kristin: './avatars/kristin.jpg',
  darlene: './avatars/darlene.jpg',
  leroy: './avatars/leroy.jpg',
  jasmine: './avatars/jasmine.jpg',
};

export const FX_RATES = {
  USD: { symbol: '$', rate: 1, flag: '🇺🇸', label: 'USD' },
  EUR: { symbol: '€', rate: 0.92, flag: '🇪🇺', label: 'EUR' },
  GBP: { symbol: '£', rate: 0.79, flag: '🇬🇧', label: 'GBP' },
  IDR: { symbol: 'Rp', rate: 15850, flag: '🇮🇩', label: 'IDR' },
};

export function getDefaultState() {
  return {
    user: {
      name: 'Elena Vance',
      email: 'elena.vance@velora.io',
      role: 'Velora Platinum Member',
      avatar: AVATARS.user,
      balanceBase: 56598.83, // + net initial tx = 56,751.23
      availableLimit: 3600,
      balanceHidden: false,
      notificationsEnabled: true,
      twoFactorEnabled: true,
      autoPayBills: false,
      defaultCurrency: 'USD',
    },
    selectedRecipientId: 'ct_1',
    selectedCardId: 'card_1',
    sendAmount: '250.00',
    sendCurrency: 'USD',
    earningPeriod: 'week',
    selectedEarningBarIdx: 1, // Monday active bar matching screenshot
    transactions: [
      { id: 'tx_1', name: 'Jerome Bell', avatar: AVATARS.jerome, date: '2026-12-25', timeLabel: 'Today, 5:32 PM', amount: 80.89, type: 'income', category: 'Transfer', status: 'Completed', account: 'AC: 4412 8821 JB09', note: 'Design sprint consultation share' },
      { id: 'tx_2', name: 'Cody Fisher', avatar: AVATARS.cody, date: '2026-12-25', timeLabel: 'Today, 2:40 PM', amount: -10.99, type: 'expense', category: 'Subscription', status: 'Completed', account: 'AC: 7821 1044 CF18', note: 'Shared cloud storage plan' },
      { id: 'tx_3', name: 'Kristin Watson', avatar: AVATARS.kristin, date: '2026-12-24', timeLabel: 'Yesterday, 6:51 PM', amount: -15.00, type: 'expense', category: 'Dining', status: 'Completed', account: 'AC: 3319 5510 KW04', note: 'Team coffee & pastries' },
      { id: 'tx_4', name: 'Darlene Frazier', avatar: AVATARS.darlene, date: '2026-12-25', timeLabel: 'Today, 9:15 AM', amount: 120.50, type: 'income', category: 'Freelance', status: 'Completed', account: 'AC: 9011 2248 DF31', note: 'UI component audit invoice' },
      { id: 'tx_5', name: 'Leroy Jenkins', avatar: AVATARS.leroy, date: '2026-12-24', timeLabel: 'Yesterday, 4:30 PM', amount: -25.75, type: 'expense', category: 'Shopping', status: 'Pending', account: 'AC: 5190 6623 LJ77', note: 'Studio desk accessory order' },
      { id: 'tx_6', name: 'Jasmine Cruz', avatar: AVATARS.jasmine, date: '2026-12-25', timeLabel: 'Today, 11:45 AM', amount: 45.00, type: 'income', category: 'Transfer', status: 'Completed', account: 'AC: 6120 9932 JC22', note: 'Split dinner reimbursement' },
      { id: 'tx_7', name: 'Courtney Henry', avatar: AVATARS.courtney, date: '2026-12-23', timeLabel: 'Dec 23, 3:12 PM', amount: -140.00, type: 'expense', category: 'Transfer', status: 'Completed', account: 'AC: 122 6122 EB12', note: 'Quarterly creative retainer' },
      { id: 'tx_8', name: 'Stripe Payout', avatar: AVATARS.user, date: '2026-12-22', timeLabel: 'Dec 22, 10:00 AM', amount: 1850.00, type: 'income', category: 'Revenue', status: 'Completed', account: 'AC: 8800 1120 ST01', note: 'Velora SaaS weekly settlement' },
      { id: 'tx_9', name: 'AWS Cloud Services', avatar: AVATARS.cody, date: '2026-12-21', timeLabel: 'Dec 21, 8:20 AM', amount: -214.40, type: 'expense', category: 'Infrastructure', status: 'Completed', account: 'AC: 4002 9981 AW99', note: 'Production hosting & CDN' },
      { id: 'tx_10', name: 'Jerome Bell', avatar: AVATARS.jerome, date: '2026-12-20', timeLabel: 'Dec 20, 4:05 PM', amount: -68.00, type: 'expense', category: 'Travel', status: 'Completed', account: 'AC: 4412 8821 JB09', note: 'Airport express & transit pass' },
      { id: 'tx_11', name: 'Darlene Frazier', avatar: AVATARS.darlene, date: '2026-12-19', timeLabel: 'Dec 19, 1:48 PM', amount: 490.00, type: 'income', category: 'Freelance', status: 'Completed', account: 'AC: 9011 2248 DF31', note: 'Product strategy workshop' },
      { id: 'tx_12', name: 'Jasmine Cruz', avatar: AVATARS.jasmine, date: '2026-12-18', timeLabel: 'Dec 18, 6:15 PM', amount: -94.25, type: 'expense', category: 'Shopping', status: 'Failed', account: 'AC: 6120 9932 JC22', note: 'Card verification retry needed' },
    ],
    bills: [
      { id: 'bill_1', title: 'Electricity Bill', subtitle: 'AC: 122 6122 EB12', amount: 85.00, dueLabel: 'Due Tomorrow', dueDays: 1, category: 'Utilities', icon: 'zap', status: 'Upcoming' },
      { id: 'bill_2', title: 'Internet Bill', subtitle: 'FiberNet Monthly Plan', amount: 49.99, dueLabel: 'Due in 3 days', dueDays: 3, category: 'Internet', icon: 'wifi', status: 'Upcoming' },
      { id: 'bill_3', title: 'Water Bill', subtitle: 'Monthly Usage Charge', amount: 35.00, dueLabel: 'Due in 5 days', dueDays: 5, category: 'Utilities', icon: 'droplets', status: 'Upcoming' },
      { id: 'bill_4', title: 'Mobile Phone Bill', subtitle: 'Unlimited Talk & Text Plan', amount: 45.00, dueLabel: 'Due in 10 days', dueDays: 10, category: 'Telecom', icon: 'smartphone', status: 'Upcoming' },
      { id: 'bill_5', title: 'Cloud Backup Pro', subtitle: '2TB Encrypted Vault', amount: 19.99, dueLabel: 'Due in 14 days', dueDays: 14, category: 'Software', icon: 'cloud', status: 'Scheduled' },
      { id: 'bill_6', title: 'Health Insurance', subtitle: 'Velora Care Plus Plan', amount: 165.00, dueLabel: 'Paid Dec 15', dueDays: 30, category: 'Insurance', icon: 'shield', status: 'Paid' },
    ],
    contacts: [
      { id: 'ct_1', name: 'Courtney Henry', account: 'AC: 122 6122 EB12', bank: 'Velora Bank', email: 'courtney.h@velora.io', avatar: AVATARS.courtney, tag: 'Favorite', totalSent: 1420.00 },
      { id: 'ct_2', name: 'Jerome Bell', account: 'AC: 4412 8821 JB09', bank: 'Chase Global', email: 'jerome.bell@studio.co', avatar: AVATARS.jerome, tag: 'Team', totalSent: 680.50 },
      { id: 'ct_3', name: 'Cody Fisher', account: 'AC: 7821 1044 CF18', bank: 'Velora Bank', email: 'cody.fisher@cloud.io', avatar: AVATARS.cody, tag: 'Team', totalSent: 310.99 },
      { id: 'ct_4', name: 'Kristin Watson', account: 'AC: 3319 5510 KW04', bank: 'Mercury Business', email: 'kristin.w@design.io', avatar: AVATARS.kristin, tag: 'Partner', totalSent: 540.00 },
      { id: 'ct_5', name: 'Darlene Frazier', account: 'AC: 9011 2248 DF31', bank: 'Velora Bank', email: 'darlene@frazier.dev', avatar: AVATARS.darlene, tag: 'Favorite', totalSent: 920.00 },
      { id: 'ct_6', name: 'Leroy Jenkins', account: 'AC: 5190 6623 LJ77', bank: 'Citibank', email: 'leroy.j@ops.co', avatar: AVATARS.leroy, tag: 'Vendor', totalSent: 415.75 },
      { id: 'ct_7', name: 'Jasmine Cruz', account: 'AC: 6120 9932 JC22', bank: 'Velora Bank', email: 'jasmine.cruz@labs.io', avatar: AVATARS.jasmine, tag: 'Favorite', totalSent: 745.00 },
    ],
    cards: [
      { id: 'card_1', name: 'Velora Card', last4: '4125', fullNumber: '0000 0000 0000 4125', expiry: '09/29', cvv: '842', network: 'VISA', limit: 12000, spent: 4280, frozen: false, style: 'indigo' },
      { id: 'card_2', name: 'Velora Business Gold', last4: '8831', fullNumber: '0000 0000 0000 8831', expiry: '11/28', cvv: '319', network: 'VISA', limit: 25000, spent: 7142, frozen: false, style: 'obsidian' },
    ],
    notifications: [
      { id: 'n_1', title: 'Incoming Transfer Received', body: 'Jerome Bell sent you +$80.89.', time: '12m ago', read: false, type: 'income' },
      { id: 'n_2', title: 'Electricity Bill Due Tomorrow', body: 'Scheduled payment of $85.00 for AC: 122 6122 EB12.', time: '2h ago', read: false, type: 'warning' },
      { id: 'n_3', title: 'Weekly Earning Goal Reached', body: 'Earning Activity grew +4.2% to $7.3K this week.', time: 'Yesterday', read: true, type: 'info' },
    ]
  };
}
