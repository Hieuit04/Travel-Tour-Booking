// Revenue chart
const drawRevenueChart = (currentDate) => {
  const currentMonth = currentDate.getMonth() + 1;
  const currentYear = currentDate.getFullYear();
  const previousDate = new Date(currentYear, currentMonth - 2, 1); // Lấy ngày 1 tháng trước
  const previousMonth = previousDate.getMonth() + 1;
  const previousYear = previousDate.getFullYear();
  // Tổng số ngày trong tháng 
  const totalDaysCurrent = new Date(currentYear, currentMonth, 0).getDate();
  const totalDaysPrevious = new Date(previousYear, previousMonth, 0).getDate();
  const totalDays = totalDaysCurrent > totalDaysPrevious ? totalDaysCurrent : totalDaysPrevious;

  const arrayDay = [];
  for (let i = 1; i <= totalDays; i++) {
    arrayDay.push(i);
  }

  const dataFinal = {
    currentMonth: currentMonth,
    currentYear: currentYear,
    previousMonth: previousMonth,
    previousYear: previousYear,
    arrayDay: arrayDay,
  }
  fetch(`/${pathAdmin}/dashboard/revenue-chart`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(dataFinal),
  })
    .then(res => res.json())
    .then(data => {
      if (data.code === 'error') {
        notyf.error(data.message);
      }
      if (data.code === 'success') {
        const currentChart = Chart.getChart(revenueChart)
        if (currentChart) {
          currentChart.destroy();
        }
        // Tạo mảng dữ liệu cho biểu đồ
        new Chart(revenueChart, {
          type: 'line',
          data: {
            labels: arrayDay,
            datasets: [
              {
                label: `Tháng ${currentMonth}/${currentYear}`,
                data: data.dataCurrentMonth,
                borderColor: '#007bff',
                borderWidth: 1.5,
              },
              {
                label: `Tháng ${previousMonth}/${previousYear}`,
                data: data.dataPreviousMonth,
                borderColor: '#ff002b',
                borderWidth: 1.5,
              }
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: 'bottom'
              }
            },
            scales: {
              x: {
                title: {
                  display: true,
                  text: 'Ngày',
                }
              },
              y: {
                title: {
                  display: true,
                  text: 'Doanh thu',
                }
              }
            }
          },
        });
      }
    })
}

const revenueChart = document.querySelector('#revenue-chart');
if (revenueChart) {
  const currentDate = new Date();
  drawRevenueChart(currentDate);
  // Bắt sự kiện lọc theo tháng 
  const filterMonth = document.querySelector('[filter-month]');
  filterMonth.addEventListener('change', () => {
    const value = filterMonth.value;
    const currentDate = new Date(value);
    drawRevenueChart(currentDate);
  });
}
// End Revenue chart
