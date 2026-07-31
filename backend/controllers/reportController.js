const Transaction = require('../models/Transaction');
const Vehicle = require('../models/Vehicle');
const FuelInventory = require('../models/FuelInventory');
const User = require('../models/User');

// @desc    Get fuel usage report
// @route   GET /api/reports/fuel-usage
// @access  Private
const getFuelUsageReport = async (req, res) => {
  try {
    const { stationId, startDate, endDate, groupBy = 'day' } = req.query;

    const query = {};
    if (stationId) query.stationId = stationId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber make model fuelType')
      .populate('driverId', 'name driverId');

    // Group data
    const groupedData = {};
    transactions.forEach(t => {
      let key;
      const date = new Date(t.createdAt);
      
      if (groupBy === 'day') {
        key = date.toISOString().split('T')[0];
      } else if (groupBy === 'month') {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else if (groupBy === 'vehicle') {
        key = t.vehicleId?._id?.toString() || 'unknown';
      } else if (groupBy === 'fuelType') {
        key = t.fuelType;
      }

      if (!groupedData[key]) {
        groupedData[key] = {
          key,
          totalFuel: 0,
          totalCost: 0,
          count: 0,
          transactions: []
        };
      }
      
      groupedData[key].totalFuel += t.quantity;
      groupedData[key].totalCost += t.totalAmount;
      groupedData[key].count += 1;
      groupedData[key].transactions.push(t);
    });

    const report = {
      period: { startDate, endDate },
      groupBy,
      total: {
        fuel: transactions.reduce((sum, t) => sum + t.quantity, 0),
        cost: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
        transactions: transactions.length
      },
      data: Object.values(groupedData)
    };

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get vehicle report
// @route   GET /api/reports/vehicles
// @access  Private
const getVehicleReport = async (req, res) => {
  try {
    const { stationId } = req.query;

    const query = {};
    if (stationId) query.stationId = stationId;

    const vehicles = await Vehicle.find(query)
      .populate('assignedDriver', 'name driverId');

    const report = await Promise.all(vehicles.map(async (vehicle) => {
      const transactions = await Transaction.find({ vehicleId: vehicle._id });
      
      const totalFuel = transactions.reduce((sum, t) => sum + t.quantity, 0);
      const totalCost = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
      
      return {
        vehicle: {
          id: vehicle._id,
          registrationNumber: vehicle.registrationNumber,
          make: vehicle.make,
          model: vehicle.model,
          fuelType: vehicle.fuelType,
          tankCapacity: vehicle.tankCapacity
        },
        driver: vehicle.assignedDriver,
        stats: {
          totalFuel,
          totalCost,
          transactionCount: transactions.length,
          averageFuel: transactions.length > 0 ? totalFuel / transactions.length : 0,
          currentFuelLevel: vehicle.currentFuelLevel,
          mileage: vehicle.mileage
        }
      };
    }));

    res.json({
      success: true,
      data: report
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get cost report
// @route   GET /api/reports/cost
// @access  Private
const getCostReport = async (req, res) => {
  try {
    const { stationId, startDate, endDate } = req.query;

    const query = {};
    if (stationId) query.stationId = stationId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const transactions = await Transaction.find(query)
      .populate('vehicleId', 'registrationNumber');

    // Calculate costs
    const totalCost = transactions.reduce((sum, t) => sum + t.totalAmount, 0);
    const averageCost = transactions.length > 0 ? totalCost / transactions.length : 0;

    // Cost by fuel type
    const costByFuelType = {};
    transactions.forEach(t => {
      if (!costByFuelType[t.fuelType]) {
        costByFuelType[t.fuelType] = { total: 0, quantity: 0, count: 0 };
      }
      costByFuelType[t.fuelType].total += t.totalAmount;
      costByFuelType[t.fuelType].quantity += t.quantity;
      costByFuelType[t.fuelType].count += 1;
    });

    // Daily cost trend
    const dailyCost = {};
    transactions.forEach(t => {
      const date = new Date(t.createdAt).toISOString().split('T')[0];
      if (!dailyCost[date]) {
        dailyCost[date] = { date, cost: 0, fuel: 0 };
      }
      dailyCost[date].cost += t.totalAmount;
      dailyCost[date].fuel += t.quantity;
    });

    res.json({
      success: true,
      data: {
        summary: {
          totalCost,
          averageCost,
          totalTransactions: transactions.length,
          totalFuel: transactions.reduce((sum, t) => sum + t.quantity, 0)
        },
        costByFuelType,
        dailyTrend: Object.values(dailyCost).sort((a, b) => a.date.localeCompare(b.date))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get monthly report
// @route   GET /api/reports/monthly
// @access  Private
const getMonthlyReport = async (req, res) => {
  try {
    const { stationId, year, month } = req.query;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const transactions = await Transaction.find({
      stationId,
      createdAt: { $gte: startDate, $lte: endDate }
    });

    // Daily breakdown
    const dailyBreakdown = {};
    for (let day = 1; day <= endDate.getDate(); day++) {
      const date = new Date(year, month - 1, day);
      const dateStr = date.toISOString().split('T')[0];
      dailyBreakdown[dateStr] = {
        date: dateStr,
        fuel: 0,
        cost: 0,
        transactions: 0
      };
    }

    transactions.forEach(t => {
      const dateStr = new Date(t.createdAt).toISOString().split('T')[0];
      if (dailyBreakdown[dateStr]) {
        dailyBreakdown[dateStr].fuel += t.quantity;
        dailyBreakdown[dateStr].cost += t.totalAmount;
        dailyBreakdown[dateStr].transactions += 1;
      }
    });

    const summary = {
      totalFuel: transactions.reduce((sum, t) => sum + t.quantity, 0),
      totalCost: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
      totalTransactions: transactions.length,
      averageDaily: transactions.length / endDate.getDate()
    };

    res.json({
      success: true,
      data: {
        summary,
        dailyBreakdown: Object.values(dailyBreakdown),
        transactions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get daily report
// @route   GET /api/reports/daily
// @access  Private
const getDailyReport = async (req, res) => {
  try {
    const { stationId, date } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const startDate = new Date(targetDate);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(targetDate);
    endDate.setHours(23, 59, 59, 999);

    const transactions = await Transaction.find({
      stationId,
      createdAt: { $gte: startDate, $lte: endDate }
    })
    .populate('vehicleId', 'registrationNumber')
    .populate('driverId', 'name')
    .populate('operatorId', 'name');

    const summary = {
      totalFuel: transactions.reduce((sum, t) => sum + t.quantity, 0),
      totalCost: transactions.reduce((sum, t) => sum + t.totalAmount, 0),
      totalTransactions: transactions.length
    };

    // Hourly breakdown
    const hourlyBreakdown = {};
    for (let hour = 0; hour < 24; hour++) {
      hourlyBreakdown[hour] = {
        hour,
        fuel: 0,
        cost: 0,
        transactions: 0
      };
    }

    transactions.forEach(t => {
      const hour = new Date(t.createdAt).getHours();
      if (hourlyBreakdown[hour]) {
        hourlyBreakdown[hour].fuel += t.quantity;
        hourlyBreakdown[hour].cost += t.totalAmount;
        hourlyBreakdown[hour].transactions += 1;
      }
    });

    res.json({
      success: true,
      data: {
        date: startDate.toISOString().split('T')[0],
        summary,
        hourlyBreakdown: Object.values(hourlyBreakdown),
        transactions
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Export report
// @route   GET /api/reports/export
// @access  Private
const exportReport = async (req, res) => {
  try {
    const { type, stationId, startDate, endDate, format = 'json' } = req.query;

    let data;
    switch (type) {
      case 'fuel':
        data = await getFuelUsageReportData({ stationId, startDate, endDate });
        break;
      case 'vehicles':
        data = await getVehicleReportData({ stationId });
        break;
      case 'cost':
        data = await getCostReportData({ stationId, startDate, endDate });
        break;
      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    if (format === 'csv') {
      // Convert to CSV
      const csv = convertToCSV(data);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=report_${type}_${Date.now()}.csv`);
      return res.send(csv);
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Helper functions
const getFuelUsageReportData = async (params) => {
  const { stationId, startDate, endDate } = params;
  const query = {};
  if (stationId) query.stationId = stationId;
  if (startDate && endDate) {
    query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }
  
  return await Transaction.find(query)
    .populate('vehicleId', 'registrationNumber')
    .populate('driverId', 'name');
};

const getVehicleReportData = async (params) => {
  const { stationId } = params;
  const query = {};
  if (stationId) query.stationId = stationId;
  
  return await Vehicle.find(query)
    .populate('assignedDriver', 'name');
};

const getCostReportData = async (params) => {
  const { stationId, startDate, endDate } = params;
  const query = {};
  if (stationId) query.stationId = stationId;
  if (startDate && endDate) {
    query.createdAt = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }
  
  return await Transaction.find(query);
};

const convertToCSV = (data) => {
  if (!data || data.length === 0) return '';
  
  const headers = Object.keys(data[0] || {});
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(h => JSON.stringify(row[h] || '')).join(','))
  ];
  
  return csv.join('\n');
};

module.exports = {
  getFuelUsageReport,
  getVehicleReport,
  getCostReport,
  getMonthlyReport,
  getDailyReport,
  exportReport
};