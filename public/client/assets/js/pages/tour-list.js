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
    "locationFrom",
    "locationTo",
    "departureDate",
    "stockAdult",
    "stockChildren",
    "stockBaby",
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

// Ph�n trang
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
// End Ph�n trang
