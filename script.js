(function () {
    'use strict';

    var STORAGE_KEY = 'clvyoun_fruit_stock';
    var MAX_QTY = 100;
    var PHONE_REGEX = /^1[3-9]\d{9}$/;

    var defaultFruits = [
        { id: 'apple', name: '红富士苹果', emoji: '🍎', maxStock: MAX_QTY },
        { id: 'banana', name: '云南小香蕉', emoji: '🍌', maxStock: MAX_QTY },
        { id: 'watermelon', name: '麒麟瓜', emoji: '🍉', maxStock: MAX_QTY }
    ];

    var fruits = [];
    var quantities = {};

    function loadStock() {
        try {
            var saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                var parsed = JSON.parse(saved);
                fruits = defaultFruits.map(function (f) {
                    return {
                        id: f.id,
                        name: f.name,
                        emoji: f.emoji,
                        maxStock: f.maxStock,
                        stock: parsed[f.id] != null ? parsed[f.id] : f.maxStock
                    };
                });
            } else {
                fruits = defaultFruits.map(function (f) {
                    return { id: f.id, name: f.name, emoji: f.emoji, maxStock: f.maxStock, stock: f.maxStock };
                });
            }
        } catch (e) {
            fruits = defaultFruits.map(function (f) {
                return { id: f.id, name: f.name, emoji: f.emoji, maxStock: f.maxStock, stock: f.maxStock };
            });
        }
        fruits.forEach(function (f) {
            quantities[f.id] = 0;
        });
    }

    function saveStock() {
        var data = {};
        fruits.forEach(function (f) {
            data[f.id] = f.stock;
        });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function getBarClass(percent) {
        if (percent <= 20) return 'low';
        if (percent <= 50) return 'medium';
        return '';
    }

    function renderFruits() {
        var container = document.getElementById('fruitList');
        container.innerHTML = '';

        fruits.forEach(function (fruit) {
            var percent = (fruit.stock / fruit.maxStock) * 100;
            var barClass = getBarClass(percent);
            var isSoldOut = fruit.stock <= 0;

            var card = document.createElement('div');
            card.className = 'fruit-card';
            card.setAttribute('data-id', fruit.id);

            card.innerHTML =
                '<div class="fruit-header">' +
                '<span class="fruit-icon">' + fruit.emoji + '</span>' +
                '<div class="fruit-info">' +
                '<div class="fruit-name">' + fruit.name + '</div>' +
                '<div class="fruit-remain">余量 <strong>' + fruit.stock + '</strong> 斤 / ' + fruit.maxStock + ' 斤</div>' +
                '<div class="remain-bar"><div class="remain-fill ' + barClass + '" style="width:' + percent + '%"></div></div>' +
                '</div></div>' +
                '<div class="fruit-control">' +
                '<span class="qty-label">预定斤数</span>' +
                '<div class="qty-stepper">' +
                '<button type="button" class="step-btn minus-btn" data-action="minus" ' + (quantities[fruit.id] <= 0 ? 'disabled' : '') + '>−</button>' +
                '<span class="qty-display"><span class="qty-num">0</span><span class="qty-unit">斤</span></span>' +
                '<button type="button" class="step-btn plus-btn" data-action="plus" ' + (isSoldOut || quantities[fruit.id] >= fruit.stock ? 'disabled' : '') + '>+</button>' +
                '</div></div>';

            container.appendChild(card);
        });
    }

    function updateQtyDisplay(fruitId) {
        var card = document.querySelector('[data-id="' + fruitId + '"]');
        if (!card) return;
        var numEl = card.querySelector('.qty-num');
        numEl.textContent = quantities[fruitId];

        var minusBtn = card.querySelector('.minus-btn');
        var plusBtn = card.querySelector('.plus-btn');
        var fruit = fruits.find(function (f) { return f.id === fruitId; });

        minusBtn.disabled = quantities[fruitId] <= 0;
        plusBtn.disabled = fruit.stock <= 0 || quantities[fruitId] >= fruit.stock;
    }

    function bindFruitEvents() {
        document.getElementById('fruitList').addEventListener('click', function (e) {
            var btn = e.target.closest('.step-btn');
            if (!btn) return;

            var card = btn.closest('.fruit-card');
            var fruitId = card.getAttribute('data-id');
            var fruit = fruits.find(function (f) { return f.id === fruitId; });
            var action = btn.getAttribute('data-action');

            if (action === 'plus') {
                if (quantities[fruitId] < fruit.stock) {
                    quantities[fruitId]++;
                }
            } else if (action === 'minus') {
                if (quantities[fruitId] > 0) {
                    quantities[fruitId]--;
                }
            }

            updateQtyDisplay(fruitId);
        });
    }

    function bindExpressToggle() {
        var toggle = document.getElementById('needExpress');
        var fields = document.getElementById('expressFields');

        toggle.addEventListener('change', function () {
            if (toggle.checked) {
                fields.hidden = false;
            } else {
                fields.hidden = true;
                clearExpressErrors();
            }
        });
    }

    function clearExpressErrors() {
        ['receiverName', 'receiverPhone', 'receiverAddress'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.classList.remove('error');
        });
    }

    function showToast(msg, type) {
        var toast = document.getElementById('toast');
        toast.textContent = msg;
        toast.className = 'toast ' + (type || '');
        toast.hidden = false;

        clearTimeout(showToast._t);
        showToast._t = setTimeout(function () {
            toast.hidden = true;
            toast.className = 'toast';
        }, 2500);
    }

    function setError(inputId, isError) {
        var el = document.getElementById(inputId);
        if (!el) return;
        if (isError) {
            el.classList.add('error');
        } else {
            el.classList.remove('error');
        }
    }

    function validatePhone(val) {
        return PHONE_REGEX.test(val.trim());
    }

    function validateForm() {
        var hasOrder = false;
        var totalQty = 0;
        fruits.forEach(function (f) {
            totalQty += quantities[f.id];
        });
        if (totalQty === 0) {
            showToast('请至少预定1斤水果哦~', 'error');
            return false;
        }

        var customerName = document.getElementById('customerName');
        var customerPhone = document.getElementById('customerPhone');
        var needExpress = document.getElementById('needExpress').checked;

        var valid = true;

        if (!customerName.value.trim()) {
            setError('customerName', true);
            showToast('请输入您的姓名', 'error');
            valid = false;
        } else {
            setError('customerName', false);
        }

        if (!customerPhone.value.trim()) {
            setError('customerPhone', true);
            if (valid) showToast('请输入联系电话', 'error');
            valid = false;
        } else if (!validatePhone(customerPhone.value)) {
            setError('customerPhone', true);
            if (valid) showToast('手机号格式不正确哦', 'error');
            valid = false;
        } else {
            setError('customerPhone', false);
        }

        if (needExpress && valid) {
            var receiverName = document.getElementById('receiverName');
            var receiverPhone = document.getElementById('receiverPhone');
            var receiverAddress = document.getElementById('receiverAddress');

            if (!receiverName.value.trim()) {
                setError('receiverName', true);
                showToast('请输入收件人姓名', 'error');
                valid = false;
            } else {
                setError('receiverName', false);
            }

            if (valid && !receiverPhone.value.trim()) {
                setError('receiverPhone', true);
                showToast('请输入收件人电话', 'error');
                valid = false;
            } else if (valid && !validatePhone(receiverPhone.value)) {
                setError('receiverPhone', true);
                showToast('收件人手机号格式不正确', 'error');
                valid = false;
            } else {
                setError('receiverPhone', false);
            }

            if (valid && !receiverAddress.value.trim()) {
                setError('receiverAddress', true);
                showToast('请输入收件地址', 'error');
                valid = false;
            } else {
                setError('receiverAddress', false);
            }
        }

        return valid;
    }

    function bindPhoneInputs() {
        ['customerPhone', 'receiverPhone'].forEach(function (id) {
            var el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', function () {
                el.value = el.value.replace(/\D/g, '');
                setError(id, false);
            });
            el.addEventListener('blur', function () {
                if (el.value && !validatePhone(el.value)) {
                    setError(id, true);
                } else {
                    setError(id, false);
                }
            });
        });
    }

    function submitOrder() {
        if (!validateForm()) return;

        fruits.forEach(function (f) {
            if (quantities[f.id] > 0) {
                f.stock -= quantities[f.id];
            }
        });
        saveStock();

        var orderList = [];
        fruits.forEach(function (f) {
            if (quantities[f.id] > 0) {
                orderList.push(f.emoji + f.name + ' ' + quantities[f.id] + '斤');
            }
        });

        var needExpress = document.getElementById('needExpress').checked;
        var expressTip = needExpress ? '（快递配送）' : '（到店自提）';

        showToast('🎉 预定成功！' + expressTip, 'success');

        resetQuantities();
        resetForm();
        renderFruits();
    }

    function resetQuantities() {
        fruits.forEach(function (f) {
            quantities[f.id] = 0;
            updateQtyDisplay(f.id);
        });
    }

    function resetForm() {
        document.getElementById('orderForm').reset();
        document.getElementById('expressFields').hidden = true;
        ['customerName', 'customerPhone', 'receiverName', 'receiverPhone', 'receiverAddress'].forEach(function (id) {
            setError(id, false);
        });
    }

    function bindSubmit() {
        document.getElementById('orderForm').addEventListener('submit', function (e) {
            e.preventDefault();
            submitOrder();
        });
    }

    function bindReset() {
        var btn = document.getElementById('resetAllBtn');
        var pressTimer = null;

        btn.addEventListener('touchstart', function () {
            pressTimer = setTimeout(function () {
                if (confirm('确定要重置所有库存和订单吗？')) {
                    localStorage.removeItem(STORAGE_KEY);
                    loadStock();
                    renderFruits();
                    showToast('库存已重置为100斤/款', 'success');
                }
            }, 800);
        });

        btn.addEventListener('touchend', function () {
            clearTimeout(pressTimer);
        });

        btn.addEventListener('click', function () {
            if (confirm('确定要重置所有库存和订单吗？')) {
                localStorage.removeItem(STORAGE_KEY);
                loadStock();
                renderFruits();
                showToast('库存已重置为100斤/款', 'success');
            }
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        loadStock();
        renderFruits();
        bindFruitEvents();
        bindExpressToggle();
        bindPhoneInputs();
        bindSubmit();
        bindReset();
    });
})();
