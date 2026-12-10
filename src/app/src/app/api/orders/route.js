import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    const body = await request.json();
    const {
      productId,
      customerName,
      customerPhone,
      governorate,
      address,
      quantity,
      sellingPrice,
    } = body;

    const qty = Number(quantity);
    const price = Number(sellingPrice);

    if (!productId || !customerName || !customerPhone || !governorate || !address || qty < 1) {
      return NextResponse.json({ error: 'Missing customer details' }, { status: 400 });
    }

    const { data: product, error: prodError } = await supabaseAdmin
      .from('products')
      .select('*')
      .eq('id', productId)
      .eq('is_active', true)
      .single();

    if (prodError || !product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (product.stock < qty) {
      return NextResponse.json({ error: 'Out of stock' }, { status: 400 });
    }

    if (price < Number(product.min_selling_price)) {
      return NextResponse.json(
        { error: `Minimum price is ${product.min_selling_price}` },
        { status: 400 }
      );
    }

    const marketerProfit = (price - Number(product.wholesale_price)) * qty;
    const orderCode = 'ORD-' + Math.floor(100000 + Math.random() * 900000);

    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert({
        order_code: orderCode,
        product_id: product.id,
        marketer_id: user.id,
        merchant_id: product.merchant_id,
        customer_name: customerName,
        customer_phone: customerPhone,
        governorate,
        address,
        quantity: qty,
        wholesale_price_at_order: product.wholesale_price,
        selling_price: price,
        marketer_profit: marketerProfit,
        status: 'pending',
      })
      .select()
      .single();

    if (orderError) {
      return NextResponse.json({ error: orderError.message }, { status: 500 });
    }

    await supabaseAdmin
      .from('products')
      .update({ stock: product.stock - qty })
      .eq('id', product.id);

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('wallet_pending, full_name')
      .eq('id', user.id)
      .single();

    await supabaseAdmin
      .from('profiles')
      .update({
        wallet_pending: Number(profile?.wallet_pending || 0) + marketerProfit,
      })
      .eq('id', user.id);

    await supabaseAdmin.from('wallet_transactions').insert({
      user_id: user.id,
      order_id: order.id,
      amount: marketerProfit,
      type: 'pending_credit',
      note: `Pending profit for ${orderCode}`,
    });

    if (process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID) {
      const text =
        `New Order: ${orderCode}\n` +
        `Product: ${product.title} (x${qty})\n` +
        `Customer: ${customerName}\n` +
        `Phone: ${customerPhone}\n` +
        `Address: ${governorate} - ${address}\n` +
        `Selling Price: ${price} EGP\n` +
        `Marketer Profit: ${marketerProfit} EGP\n` +
        `Marketer: ${profile?.full_name || user.email}`;

      try {
        await fetch(
          `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: process.env.TELEGRAM_CHAT_ID,
              text,
            }),
          }
        );
      } catch (_e) {
      }
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
                               }
      
