// Box Filter Section 9
const buttonFilter = document.querySelector('.section-9 .inner-button-filter');
if (buttonFilter) {
  const boxLeft = document.querySelector('.section-9 .inner-left');
  buttonFilter.addEventListener('click', () => {
    boxLeft.classList.toggle('show');
  })
}
// End Box Filter Section 9

// Box filter
const boxFilter = document.querySelector('.box-filter');
if (boxFilter) {
  const url = new URL(`${window.location.origin}/search`);
  const filterList = [
    "keyword",
    "locationFrom",
    "locationTo",
    "departureDate",
    "stockAdult",
    "stockChildren",
    "price"
  ]
  const buttonApply = boxFilter.querySelector('.inner-button');
  buttonApply.addEventListener('click', () => {
    for (const filter of filterList) {
      const input = boxFilter.querySelector(`[name="${filter}"]`);
      if (input) {
        const value = input.value;
        if (value && value !== "0") {
          url.searchParams.set(filter, value);
        } else {
          url.searchParams.delete(filter);
        }
      }
    }
    // Giữ cách sắp xếp đang chọn khi lọc
    const sort = urlCurrent.searchParams.get("sort");
    if (sort) url.searchParams.set("sort", sort);
    window.location.href = url.toString();
  })
  // Hiển thị filter đã chọn
  const urlCurrent = new URL(window.location.href);
  filterList.forEach((filter) => {
    const valueCurrent = urlCurrent.searchParams.get(filter);
    if (valueCurrent) {
      boxFilter.querySelector(`[name="${filter}"]`).value = valueCurrent;
    }
  })
  // end Hiển thị filter đã chọn
}
// end Box filter

// Phan trang
const buttonsPagination = document.querySelectorAll('[button-pagination]');
if(buttonsPagination.length > 0) {
  let url = new URL(window.location.href);
  buttonsPagination.forEach(button => {
    button.addEventListener('click', () => {
      const page = button.getAttribute('button-pagination');
      url.searchParams.set('page', page);
      window.location.href = url.href;
    });
  });
}
// End Phaan trang

// Sắp xếp theo giá
document.querySelectorAll('[button-sort]').forEach(button => {
  const url = new URL(window.location.href);
  const sort = button.getAttribute('button-sort');
  button.classList.toggle('active', url.searchParams.get('sort') === sort);
  button.addEventListener('click', (event) => {
    event.preventDefault();
    url.searchParams.set('sort', sort);
    url.searchParams.delete('page');
    window.location.href = url.href;
  });
});
// End Sắp xếp theo giá
