const axios = require('axios');

class PriorityInbox {
  static API_URL = 'http://4.224.186.213/evaluation-service/notifications';

  static PRIORITY_WEIGHTS = {
    Placement: 10,
    Result: 5,
    Event: 1
  };

  constructor() {
    this.notifications = [];
  }

  calculatePriorityScore(notification) {
    const type = notification.notificationType || 'Event';
    const weight = PriorityInbox.PRIORITY_WEIGHTS[type] || 1;

    let createdAt = new Date();
    if (notification.createdAt) {
      const parsed = new Date(notification.createdAt);
      if (!Number.isNaN(parsed.getTime())) createdAt = parsed;
    }

    const now = new Date();
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysOld = Math.floor((now - createdAt) / msPerDay);
    const recencyBoost = Math.max(0, 10 - daysOld);

    return weight * recencyBoost;
  }

  async fetchNotifications() {
    try {
      const res = await axios.get(PriorityInbox.API_URL, { timeout: 5000 });
      return Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      console.error('Error fetching notifications:', err.message || err);
      return this._sampleData();
    }
  }

  _sampleData() {
    return [
      { id: '1', notificationType: 'Placement', title: 'TCS Offer', message: 'You got selected', createdAt: '2026-05-18T10:00:00Z' },
      { id: '2', notificationType: 'Result',    title: 'Semester Results', message: 'Results published', createdAt: '2026-05-17T09:00:00Z' },
      { id: '3', notificationType: 'Event',     title: 'Tech Talk', message: 'AI workshop', createdAt: '2026-05-16T14:00:00Z' },
      { id: '4', notificationType: 'Placement', title: 'Infosys Round 2', message: 'Interview scheduled', createdAt: '2026-05-18T08:00:00Z' },
      { id: '5', notificationType: 'Result',    title: 'GPA Updated', message: 'Your GPA is 8.5', createdAt: '2026-05-15T11:00:00Z' }
    ];
  }

  async getTop10() {
    const notifications = await this.fetchNotifications();
    if (!notifications || notifications.length === 0) return [];

    const scored = notifications.map(n => ({ score: this.calculatePriorityScore(n), n }));
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 10);

    return top.map((item, idx) => {
      const notif = item.n;
      return {
        rank: idx + 1,
        id: notif.id || 'N/A',
        type: notif.notificationType || 'Unknown',
        title: notif.title || 'No Title',
        message: notif.message || '',
        priority_score: Math.round(item.score * 100) / 100,
        created_at: notif.createdAt || 'N/A',
        priority_level: this._getPriorityLevel(item.score)
      };
    });
  }

  _getPriorityLevel(score) {
    if (score >= 50) return '🔴 CRITICAL';
    if (score >= 20) return '🟠 HIGH';
    if (score >= 5)  return '🟡 MEDIUM';
    return '🟢 LOW';
  }

  async displayTop10() {
    const top = await this.getTop10();
    console.log('\n' + '='.repeat(90));
    console.log('🎯 TOP 10 PRIORITY NOTIFICATIONS');
    console.log('='.repeat(90));
    console.log(`${'Rank'.padEnd(5)} ${'Type'.padEnd(12)} ${'Level'.padEnd(15)} ${'Score'.padEnd(8)} ${'Title'.padEnd(35)} ${'Created'}`);
    console.log('-'.repeat(90));
    for (const t of top) {
      const title = (t.title || '').substring(0, 35).padEnd(35);
      const created = (t.created_at || '').slice(-10).padEnd(15);
      console.log(`${String(t.rank).padEnd(5)} ${t.type.padEnd(12)} ${t.priority_level.padEnd(15)} ${String(t.priority_score).padEnd(8)} ${title} ${created}`);
    }
    console.log('='.repeat(90) + '\n');
  }
}

module.exports = PriorityInbox;


if (require.main === module) {
  (async () => {
    const inbox = new PriorityInbox();
    await inbox.displayTop10();
  })();
}