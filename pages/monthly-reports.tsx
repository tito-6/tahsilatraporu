import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Select,
  Button,
  Grid,
  GridItem,
  Card,
  CardHeader,
  CardBody,
  Text,
  useToast,
  Spinner,
  Center,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  IconButton
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@chakra-ui/icons';
import { FaPrint } from 'react-icons/fa';
import axios from 'axios';

interface PaymentSummary {
  payment_method: string;
  total_tl: number;
  total_usd: number;
}

interface MonthlyData {
  mkm_payments: PaymentSummary[];
  msm_payments: PaymentSummary[];
  combined_payments: PaymentSummary[];
  mkm_total: { total_tl: number; total_usd: number };
  msm_total: { total_tl: number; total_usd: number };
  grand_total: { total_tl: number; total_usd: number };
  month_name: string;
  year: number;
}

const MonthlyReports: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [monthlyData, setMonthlyData] = useState<MonthlyData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const toast = useToast();

  const months = [
    { value: 1, name: 'Ocak' },
    { value: 2, name: 'Şubat' },
    { value: 3, name: 'Mart' },
    { value: 4, name: 'Nisan' },
    { value: 5, name: 'Mayıs' },
    { value: 6, name: 'Haziran' },
    { value: 7, name: 'Temmuz' },
    { value: 8, name: 'Ağustos' },
    { value: 9, name: 'Eylül' },
    { value: 10, name: 'Ekim' },
    { value: 11, name: 'Kasım' },
    { value: 12, name: 'Aralık' }
  ];

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  const fetchMonthlyData = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/reports/monthly-breakdown', {
        params: {
          year: selectedYear,
          month: selectedMonth
        }
      });
      
      if (response.data.success) {
        setMonthlyData(response.data.data);
      } else {
        toast({
          title: 'Error',
          description: 'Failed to fetch monthly data',
          status: 'error',
          duration: 3000,
          isClosable: true,
        });
      }
    } catch (error) {
      console.error('Error fetching monthly data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch monthly data',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyData();
  }, [selectedYear, selectedMonth]);

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const renderPaymentTable = (title: string, payments: PaymentSummary[], total: { total_tl: number; total_usd: number }) => (
    <Card>
      <CardHeader>
        <Heading size="md" textAlign="center">{title}</Heading>
      </CardHeader>
      <CardBody>
        <TableContainer>
          <Table variant="simple" size="sm">
            <Thead>
              <Tr bg="blue.50">
                <Th>Ödeme Nedeni</Th>
                <Th textAlign="right">Toplam TL</Th>
                <Th textAlign="right">Toplam USD</Th>
              </Tr>
            </Thead>
            <Tbody>
              <Tr>
                <Td fontWeight="bold">Banka Havalesi</Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Bank Transfer')?.total_tl || 0)}
                </Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Bank Transfer')?.total_usd || 0)}
                </Td>
              </Tr>
              <Tr>
                <Td fontWeight="bold">Nakit</Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Cash')?.total_tl || 0)}
                </Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Cash')?.total_usd || 0)}
                </Td>
              </Tr>
              <Tr>
                <Td fontWeight="bold">Çek</Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Check')?.total_tl || 0)}
                </Td>
                <Td textAlign="right">
                  {formatCurrency(payments.find(p => p.payment_method === 'Check')?.total_usd || 0)}
                </Td>
              </Tr>
              <Tr bg="yellow.100">
                <Td fontWeight="bold">Genel Toplam</Td>
                <Td textAlign="right" fontWeight="bold">
                  {formatCurrency(total.total_tl)}
                </Td>
                <Td textAlign="right" fontWeight="bold">
                  {formatCurrency(total.total_usd)}
                </Td>
              </Tr>
            </Tbody>
          </Table>
        </TableContainer>
      </CardBody>
    </Card>
  );

  const monthName = months.find(m => m.value === selectedMonth)?.name || '';

  return (
    <Container maxW="container.xl" py={8}>
        <VStack spacing={6} align="stretch">
          {/* Header */}
          <HStack justify="space-between" align="center">
            <Heading size="lg">Aylık Tahsilat Raporu</Heading>
            <HStack spacing={4}>
              <Select
                value={selectedYear}
                onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                width="120px"
              >
                {years.map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </Select>
              <Select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                width="140px"
              >
                {months.map(month => (
                  <option key={month.value} value={month.value}>{month.name}</option>
                ))}
              </Select>
              <Menu>
                <MenuButton
                  as={Button}
                  rightIcon={<ChevronDownIcon />}
                  colorScheme="blue"
                  isLoading={loading}
                >
                  Actions
                </MenuButton>
                <MenuList>
                  <MenuItem icon={<FaPrint />} onClick={handlePrint}>
                    Print Report
                  </MenuItem>
                </MenuList>
              </Menu>
            </HStack>
          </HStack>

          {/* Content */}
          {loading ? (
            <Center py={20}>
              <Spinner size="xl" color="blue.500" />
            </Center>
          ) : monthlyData ? (
            <>
              {/* Month/Year Title */}
              <Box textAlign="center" py={4}>
                <Heading size="xl">
                  {monthName.toUpperCase()} AYI {selectedYear} TAHSİLATLAR
                </Heading>
              </Box>

              {/* Three Column Layout */}
              <Grid templateColumns="repeat(3, 1fr)" gap={6}>
                <GridItem>
                  {renderPaymentTable(
                    `${monthName.toUpperCase()} AYI MKM TAHSİLATLAR`,
                    monthlyData.mkm_payments,
                    monthlyData.mkm_total
                  )}
                </GridItem>
                
                <GridItem>
                  {renderPaymentTable(
                    `${monthName.toUpperCase()} AYI MSM TAHSİLATLAR`,
                    monthlyData.msm_payments,
                    monthlyData.msm_total
                  )}
                </GridItem>
                
                <GridItem>
                  {renderPaymentTable(
                    `${monthName.toUpperCase()} AYI GENEL`,
                    monthlyData.combined_payments,
                    monthlyData.grand_total
                  )}
                </GridItem>
              </Grid>
            </>
          ) : (
            <Center py={20}>
              <Text>No data available for selected period</Text>
            </Center>
          )}
        </VStack>
        
        {/* Print Styles */}
        <style jsx global>{`
          @media print {
            @page {
              size: A4 landscape;
              margin: 1cm;
            }
            
            body * {
              visibility: hidden;
            }
            
            .print-area, .print-area * {
              visibility: visible;
            }
            
            .print-area {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              font-family: 'Century Gothic', Arial, sans-serif !important;
            }
            
            .chakra-heading {
              font-family: 'Century Gothic', Arial, sans-serif !important;
              font-weight: bold !important;
            }
            
            .chakra-table {
              border-collapse: collapse !important;
            }
            
            .chakra-table th,
            .chakra-table td {
              border: 1px solid #000 !important;
              padding: 8px !important;
              font-size: 12px !important;
            }
            
            .chakra-table th {
              background-color: #f5f5f5 !important;
              font-weight: bold !important;
            }
            
            /* Hide navigation and other UI elements */
            .chakra-container > div:first-child {
              display: none !important;
            }
          }
        `}</style>
      </Container>
  );
};

export default MonthlyReports;